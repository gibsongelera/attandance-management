<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;

class SettingsController extends Controller
{
    /**
     * Get application settings.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        
        // Only admins can view settings
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $settings = [
            'app_name' => config('app.name', 'ZPPSU AMS'),
            'background_color' => Cache::get('app_background_color', '#1E3A8A'),
            'theme' => Cache::get('app_theme', 'blue'),
            'logo' => Cache::get('app_logo', null),
            'logo_url' => Cache::get('app_logo') ? Storage::url(Cache::get('app_logo')) : null,
        ];

        return response()->json([
            'status' => 'success',
            'data' => $settings,
        ]);
    }

    /**
     * Update application settings.
     */
    public function update(Request $request)
    {
        $user = $request->user();
        
        // Only admins can update settings
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'app_name' => 'sometimes|string|max:255',
            'background_color' => 'sometimes|string|max:7', // For hex colors like #1E3A8A
            'theme' => 'sometimes|string|in:blue,green,red,purple,orange',
        ]);

        if ($request->has('app_name')) {
            Cache::put('app_name', $request->app_name, now()->addYears(10));
        }

        if ($request->has('background_color')) {
            Cache::put('app_background_color', $request->background_color, now()->addYears(10));
        }

        if ($request->has('theme')) {
            Cache::put('app_theme', $request->theme, now()->addYears(10));
        }

        $settings = [
            'app_name' => Cache::get('app_name', config('app.name', 'ZPPSU AMS')),
            'background_color' => Cache::get('app_background_color', '#1E3A8A'),
            'theme' => Cache::get('app_theme', 'blue'),
            'logo' => Cache::get('app_logo', null),
            'logo_url' => Cache::get('app_logo') ? Storage::url(Cache::get('app_logo')) : null,
        ];

        return response()->json([
            'status' => 'success',
            'message' => 'Settings updated successfully',
            'data' => $settings,
        ]);
    }

    /**
     * Upload application logo.
     */
    public function uploadLogo(Request $request)
    {
        $user = $request->user();
        
        // Only admins can upload logo
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'logo' => 'required|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
        ]);

        if ($request->hasFile('logo')) {
            // Delete old logo if exists
            $oldLogo = Cache::get('app_logo');
            if ($oldLogo) {
                Storage::disk('public')->delete($oldLogo);
            }

            // Store new logo
            $path = $request->file('logo')->store('logos', 'public');
            
            Cache::put('app_logo', $path, now()->addYears(10));

            return response()->json([
                'status' => 'success',
                'message' => 'Logo uploaded successfully',
                'data' => [
                    'logo_url' => Storage::url($path),
                    'logo' => $path,
                ],
            ]);
        }

        return response()->json([
            'status' => 'error',
            'message' => 'No file uploaded',
        ], 400);
    }
}
