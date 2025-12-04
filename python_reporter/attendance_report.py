#!/usr/bin/env python3
"""
Student Attendance Tracker - Offline Report Generator

This script generates attendance reports from MySQL database.
Can be compiled to .exe using PyInstaller.

Usage:
    python attendance_report.py --class_id=3 --month=09 --year=2025
    python attendance_report.py --class_id=3 --start_date=2025-09-01 --end_date=2025-09-30
    python attendance_report.py --class_id=3 --start_date=2025-09-01 --end_date=2025-09-30 --format=pdf

Requirements:
    pip install mysql-connector-python pandas reportlab fpdf2 argparse
"""

import argparse
import sys
import os
from datetime import datetime, timedelta
import calendar
import mysql.connector
import pandas as pd
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch


class AttendanceReporter:
    def __init__(self, host='127.0.0.1', port=3306, user='root', password='', database='attendance_tracker'):
        """Initialize database connection"""
        try:
            self.conn = mysql.connector.connect(
                host=host,
                port=port,
                user=user,
                password=password,
                database=database
            )
            self.cursor = self.conn.cursor(dictionary=True)
            print(f"✅ Connected to MySQL database: {database}")
        except mysql.connector.Error as err:
            print(f"❌ Error connecting to MySQL: {err}")
            sys.exit(1)

    def __del__(self):
        """Close database connection"""
        if hasattr(self, 'conn') and self.conn.is_connected():
            self.cursor.close()
            self.conn.close()

    def get_class_info(self, class_id):
        """Get class information"""
        query = """
        SELECT sc.*, u.name as teacher_name 
        FROM school_classes sc 
        JOIN users u ON sc.teacher_id = u.id 
        WHERE sc.id = %s
        """
        self.cursor.execute(query, (class_id,))
        return self.cursor.fetchone()

    def get_students_in_class(self, class_id):
        """Get all students in a class"""
        query = """
        SELECT id, name, student_number, email, date_of_birth
        FROM students 
        WHERE class_id = %s 
        ORDER BY name
        """
        self.cursor.execute(query, (class_id,))
        return self.cursor.fetchall()

    def get_attendance_data(self, class_id, start_date, end_date):
        """Get attendance data for specified date range"""
        query = """
        SELECT a.*, s.name as student_name, s.student_number
        FROM attendances a
        JOIN students s ON a.student_id = s.id
        WHERE a.class_id = %s AND a.date BETWEEN %s AND %s
        ORDER BY a.date, s.name
        """
        self.cursor.execute(query, (class_id, start_date, end_date))
        return self.cursor.fetchall()

    def generate_attendance_summary(self, class_id, start_date, end_date):
        """Generate attendance summary for the specified period"""
        class_info = self.get_class_info(class_id)
        if not class_info:
            print(f"❌ Class with ID {class_id} not found")
            return None

        students = self.get_students_in_class(class_id)
        attendance_records = self.get_attendance_data(class_id, start_date, end_date)

        # Convert to DataFrame for easier manipulation
        attendance_df = pd.DataFrame(attendance_records)
        
        # Create summary for each student
        summary_data = []
        
        for student in students:
            student_attendance = attendance_df[attendance_df['student_id'] == student['id']] if not attendance_df.empty else pd.DataFrame()
            
            present_count = len(student_attendance[student_attendance['status'] == 'present'])
            absent_count = len(student_attendance[student_attendance['status'] == 'absent'])
            late_count = len(student_attendance[student_attendance['status'] == 'late'])
            total_recorded = len(student_attendance)
            
            # Calculate attendance percentage
            attendance_percentage = round((present_count + late_count) / total_recorded * 100, 2) if total_recorded > 0 else 0
            
            summary_data.append({
                'student_id': student['id'],
                'student_name': student['name'],
                'student_number': student['student_number'],
                'email': student['email'],
                'total_recorded': total_recorded,
                'present_count': present_count,
                'absent_count': absent_count,
                'late_count': late_count,
                'attendance_percentage': attendance_percentage
            })

        return {
            'class_info': class_info,
            'students_summary': summary_data,
            'attendance_records': attendance_records,
            'date_range': {
                'start_date': start_date,
                'end_date': end_date
            }
        }

    def save_csv_report(self, data, filename):
        """Save report as CSV file"""
        if not data or not data['students_summary']:
            print("❌ No data to save")
            return False

        df = pd.DataFrame(data['students_summary'])
        df.to_csv(filename, index=False)
        print(f"✅ CSV report saved as: {filename}")
        return True

    def save_pdf_report(self, data, filename):
        """Save report as PDF file"""
        if not data or not data['students_summary']:
            print("❌ No data to save")
            return False

        doc = SimpleDocTemplate(filename, pagesize=A4)
        styles = getSampleStyleSheet()
        story = []

        # Title
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=18,
            spaceAfter=20,
            alignment=1  # Center alignment
        )
        
        class_info = data['class_info']
        title = f"Attendance Report - {class_info['class_name']}"
        story.append(Paragraph(title, title_style))
        
        # Class information
        info_data = [
            ['Class Name:', class_info['class_name']],
            ['Subject:', class_info['subject'] or 'N/A'],
            ['Teacher:', class_info['teacher_name']],
            ['Report Period:', f"{data['date_range']['start_date']} to {data['date_range']['end_date']}"],
            ['Generated:', datetime.now().strftime('%Y-%m-%d %H:%M:%S')]
        ]
        
        info_table = Table(info_data, colWidths=[2*inch, 4*inch])
        info_table.setStyle(TableStyle([
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('TOPPADDING', (0, 0), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        
        story.append(info_table)
        story.append(Spacer(1, 20))

        # Summary statistics
        students_summary = data['students_summary']
        total_students = len(students_summary)
        avg_attendance = sum(s['attendance_percentage'] for s in students_summary) / total_students if total_students > 0 else 0
        
        summary_style = ParagraphStyle(
            'Summary',
            parent=styles['Normal'],
            fontSize=12,
            spaceAfter=10
        )
        
        story.append(Paragraph(f"<b>Summary Statistics:</b>", summary_style))
        story.append(Paragraph(f"Total Students: {total_students}", summary_style))
        story.append(Paragraph(f"Average Attendance Rate: {avg_attendance:.2f}%", summary_style))
        story.append(Spacer(1, 15))

        # Student attendance table
        table_data = [['Student Name', 'Student Number', 'Present', 'Late', 'Absent', 'Total', 'Attendance %']]
        
        for student in students_summary:
            table_data.append([
                student['student_name'],
                student['student_number'],
                str(student['present_count']),
                str(student['late_count']),
                str(student['absent_count']),
                str(student['total_recorded']),
                f"{student['attendance_percentage']:.1f}%"
            ])

        table = Table(table_data, repeatRows=1)
        table.setStyle(TableStyle([
            # Header row
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 11),
            
            # Data rows
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            
            # Alternating row colors
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.lightgrey, colors.white]),
        ]))

        story.append(table)
        
        try:
            doc.build(story)
            print(f"✅ PDF report saved as: {filename}")
            return True
        except Exception as e:
            print(f"❌ Error creating PDF: {e}")
            return False


def parse_arguments():
    """Parse command line arguments"""
    parser = argparse.ArgumentParser(
        description='Generate attendance reports for Student Attendance Tracker',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s --class_id=1 --month=9 --year=2025
  %(prog)s --class_id=1 --start_date=2025-09-01 --end_date=2025-09-30
  %(prog)s --class_id=1 --month=9 --year=2025 --format=pdf
  %(prog)s --class_id=1 --start_date=2025-09-01 --end_date=2025-09-30 --format=csv --output=my_report
        """
    )
    
    # Required arguments
    parser.add_argument('--class_id', type=int, required=True,
                        help='Class ID to generate report for')
    
    # Date range options (mutually exclusive groups)
    date_group = parser.add_mutually_exclusive_group(required=True)
    date_group.add_argument('--month', type=int, choices=range(1, 13),
                           help='Month (1-12, requires --year)')
    date_group.add_argument('--start_date', type=str,
                           help='Start date (YYYY-MM-DD format)')
    
    parser.add_argument('--year', type=int,
                        help='Year (required with --month)')
    parser.add_argument('--end_date', type=str,
                        help='End date (YYYY-MM-DD format, required with --start_date)')
    
    # Optional arguments
    parser.add_argument('--format', choices=['csv', 'pdf'], default='csv',
                        help='Output format (default: csv)')
    parser.add_argument('--output', type=str,
                        help='Output filename (without extension)')
    
    # Database connection arguments
    parser.add_argument('--host', default='127.0.0.1',
                        help='MySQL host (default: 127.0.0.1)')
    parser.add_argument('--port', type=int, default=3306,
                        help='MySQL port (default: 3306)')
    parser.add_argument('--user', default='root',
                        help='MySQL username (default: root)')
    parser.add_argument('--password', default='',
                        help='MySQL password (default: empty)')
    parser.add_argument('--database', default='attendance_tracker',
                        help='MySQL database name (default: attendance_tracker)')
    
    args = parser.parse_args()
    
    # Validate arguments
    if args.month and not args.year:
        parser.error("--year is required when --month is specified")
    
    if args.start_date and not args.end_date:
        parser.error("--end_date is required when --start_date is specified")
    
    return args


def main():
    """Main function"""
    print("🎓 Student Attendance Tracker - Report Generator")
    print("=" * 50)
    
    args = parse_arguments()
    
    # Calculate date range
    if args.month and args.year:
        # Get first and last day of the month
        start_date = datetime(args.year, args.month, 1).date()
        last_day = calendar.monthrange(args.year, args.month)[1]
        end_date = datetime(args.year, args.month, last_day).date()
        period_name = f"{calendar.month_name[args.month]}_{args.year}"
    else:
        # Parse custom date range
        try:
            start_date = datetime.strptime(args.start_date, '%Y-%m-%d').date()
            end_date = datetime.strptime(args.end_date, '%Y-%m-%d').date()
            period_name = f"{args.start_date}_to_{args.end_date}"
        except ValueError as e:
            print(f"❌ Invalid date format: {e}")
            print("Use YYYY-MM-DD format for dates")
            sys.exit(1)
    
    if start_date > end_date:
        print("❌ Start date cannot be after end date")
        sys.exit(1)
    
    print(f"📅 Report period: {start_date} to {end_date}")
    print(f"📚 Class ID: {args.class_id}")
    print(f"📄 Format: {args.format.upper()}")
    
    # Create reporter instance
    reporter = AttendanceReporter(
        host=args.host,
        port=args.port,
        user=args.user,
        password=args.password,
        database=args.database
    )
    
    # Generate report data
    print("\n📊 Generating attendance summary...")
    data = reporter.generate_attendance_summary(args.class_id, start_date, end_date)
    
    if not data:
        print("❌ Failed to generate report")
        sys.exit(1)
    
    # Generate filename
    if args.output:
        filename = f"{args.output}.{args.format}"
    else:
        class_name = data['class_info']['class_name'].replace(' ', '_').replace('/', '_')
        filename = f"Class_{class_name}_{period_name}_Report.{args.format}"
    
    # Save report
    print(f"\n💾 Saving report as {args.format.upper()}...")
    
    if args.format == 'csv':
        success = reporter.save_csv_report(data, filename)
    else:  # PDF
        success = reporter.save_pdf_report(data, filename)
    
    if success:
        file_size = os.path.getsize(filename) / 1024  # KB
        print(f"📁 File size: {file_size:.1f} KB")
        print(f"📍 File location: {os.path.abspath(filename)}")
        print("\n✅ Report generated successfully!")
        
        # Print summary
        print(f"\n📈 Summary:")
        print(f"   Class: {data['class_info']['class_name']}")
        print(f"   Teacher: {data['class_info']['teacher_name']}")
        print(f"   Students: {len(data['students_summary'])}")
        if data['students_summary']:
            avg_attendance = sum(s['attendance_percentage'] for s in data['students_summary']) / len(data['students_summary'])
            print(f"   Average Attendance: {avg_attendance:.1f}%")
    else:
        print("❌ Failed to save report")
        sys.exit(1)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Report generation cancelled by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        sys.exit(1)
