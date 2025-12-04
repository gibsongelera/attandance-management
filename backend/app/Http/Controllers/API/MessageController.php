<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MessageController extends Controller
{
    /**
     * Get conversations for the authenticated user
     */
    public function getConversations(Request $request)
    {
        $user = $request->user();
        
        $conversations = DB::table('messages')
            ->select([
                DB::raw('CASE 
                    WHEN sender_id = ' . $user->id . ' THEN recipient_id 
                    ELSE sender_id 
                END as contact_id'),
                DB::raw('MAX(created_at) as last_message_time'),
                DB::raw('(SELECT message FROM messages m2 
                    WHERE ((m2.sender_id = ' . $user->id . ' AND m2.recipient_id = contact_id) 
                        OR (m2.sender_id = contact_id AND m2.recipient_id = ' . $user->id . '))
                    ORDER BY m2.created_at DESC LIMIT 1) as last_message'),
                DB::raw('(SELECT COUNT(*) FROM messages m3 
                    WHERE m3.recipient_id = ' . $user->id . ' 
                    AND m3.sender_id = contact_id 
                    AND m3.is_read = false) as unread_count')
            ])
            ->where(function($query) use ($user) {
                $query->where('sender_id', $user->id)
                      ->orWhere('recipient_id', $user->id);
            })
            ->groupBy('contact_id')
            ->orderBy('last_message_time', 'desc')
            ->get();

        // Get user details for each contact
        $contactIds = $conversations->pluck('contact_id');
        $contacts = User::whereIn('id', $contactIds)->get()->keyBy('id');

        $conversationList = $conversations->map(function($conversation) use ($contacts) {
            $contact = $contacts[$conversation->contact_id];
            return [
                'id' => $contact->id,
                'name' => $contact->name,
                'email' => $contact->email,
                'role' => $contact->role,
                'last_message' => $conversation->last_message,
                'last_message_time' => $conversation->last_message_time,
                'unread_count' => $conversation->unread_count,
                'is_online' => false, // TODO: Implement online status
            ];
        });

        return response()->json([
            'status' => 'success',
            'conversations' => $conversationList,
        ]);
    }

    /**
     * Get messages between authenticated user and another user
     */
    public function getMessages(Request $request, $userId)
    {
        $user = $request->user();
        
        $messages = Message::conversation($user->id, $userId)
                           ->with(['sender', 'recipient'])
                           ->orderBy('created_at', 'asc')
                           ->get();

        // Mark messages as read
        Message::where('sender_id', $userId)
               ->where('recipient_id', $user->id)
               ->unread()
               ->update(['is_read' => true]);

        return response()->json([
            'status' => 'success',
            'messages' => $messages,
        ]);
    }

    /**
     * Send a message
     */
    public function sendMessage(Request $request)
    {
        $request->validate([
            'recipient_id' => 'required|exists:users,id',
            'message' => 'required|string|max:1000',
        ]);

        $user = $request->user();
        
        // Check if users are allowed to message each other based on roles
        $recipient = User::findOrFail($request->recipient_id);
        
        if (!$this->canMessageUser($user, $recipient)) {
            return response()->json([
                'status' => 'error',
                'message' => 'You are not allowed to message this user',
            ], 403);
        }

        $message = Message::create([
            'sender_id' => $user->id,
            'recipient_id' => $request->recipient_id,
            'message' => $request->message,
        ]);

        $message->load(['sender', 'recipient']);

        return response()->json([
            'status' => 'success',
            'message' => $message,
        ]);
    }

    /**
     * Get users that can be messaged
     */
    public function getContactsList(Request $request)
    {
        $user = $request->user();
        $contacts = collect();

        switch ($user->role) {
            case 'admin':
                // Admin can message everyone
                $contacts = User::where('id', '!=', $user->id)->get();
                break;
                
            case 'teacher':
                // Teachers can message students and admins
                $contacts = User::where('id', '!=', $user->id)
                               ->whereIn('role', ['student', 'admin'])
                               ->get();
                break;
                
            case 'student':
                // Students can message teachers and admins
                $contacts = User::where('id', '!=', $user->id)
                               ->whereIn('role', ['teacher', 'admin'])
                               ->get();
                break;
        }

        return response()->json([
            'status' => 'success',
            'contacts' => $contacts->map(function($contact) {
                return [
                    'id' => $contact->id,
                    'name' => $contact->name,
                    'email' => $contact->email,
                    'role' => $contact->role,
                ];
            }),
        ]);
    }

    /**
     * Get unread message count
     */
    public function getUnreadCount(Request $request)
    {
        $user = $request->user();
        
        $unreadCount = Message::where('recipient_id', $user->id)
                              ->unread()
                              ->count();

        return response()->json([
            'status' => 'success',
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Check if a user can message another user based on roles
     */
    private function canMessageUser(User $sender, User $recipient): bool
    {
        // Admin can message anyone
        if ($sender->role === 'admin') {
            return true;
        }

        // Teachers can message students and admins
        if ($sender->role === 'teacher') {
            return in_array($recipient->role, ['student', 'admin']);
        }

        // Students can message teachers and admins
        if ($sender->role === 'student') {
            return in_array($recipient->role, ['teacher', 'admin']);
        }

        return false;
    }
}
