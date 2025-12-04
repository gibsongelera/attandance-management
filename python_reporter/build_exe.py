#!/usr/bin/env python3
"""
Build script to create executable from attendance_report.py

This script uses PyInstaller to create a standalone executable
that can be distributed without requiring Python installation.

Usage:
    python build_exe.py
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

def run_command(command, description):
    """Run a command and handle errors"""
    print(f"🔄 {description}...")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✅ {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} failed:")
        print(f"   Command: {command}")
        print(f"   Error: {e.stderr}")
        return False

def main():
    """Main build function"""
    print("🏗️  Building Student Attendance Report Generator")
    print("=" * 55)
    
    # Check if we're in the right directory
    if not os.path.exists('attendance_report.py'):
        print("❌ attendance_report.py not found in current directory")
        print("   Please run this script from the python_reporter directory")
        sys.exit(1)
    
    # Check if PyInstaller is installed
    try:
        subprocess.run(['pyinstaller', '--version'], capture_output=True, check=True)
    except (subprocess.CalledProcessError, FileNotFoundError):
        print("❌ PyInstaller not found. Installing...")
        if not run_command('pip install pyinstaller', 'Installing PyInstaller'):
            sys.exit(1)
    
    # Clean previous builds
    if os.path.exists('dist'):
        print("🧹 Cleaning previous build...")
        shutil.rmtree('dist')
    if os.path.exists('build'):
        shutil.rmtree('build')
    if os.path.exists('attendance_report.spec'):
        os.remove('attendance_report.spec')
    
    # PyInstaller command
    pyinstaller_cmd = [
        'pyinstaller',
        '--onefile',  # Create a single executable file
        '--console',  # Keep console window (for output)
        '--name=attendance_report',  # Name of the executable
        '--add-data=requirements.txt;.',  # Include requirements file
        '--hidden-import=mysql.connector',  # Ensure MySQL connector is included
        '--hidden-import=pandas',
        '--hidden-import=reportlab',
        '--clean',  # Clean cache before building
        'attendance_report.py'
    ]
    
    print("🔨 Building executable with PyInstaller...")
    print(f"   Command: {' '.join(pyinstaller_cmd)}")
    
    try:
        result = subprocess.run(pyinstaller_cmd, check=True)
        print("✅ Build completed successfully!")
    except subprocess.CalledProcessError as e:
        print(f"❌ Build failed: {e}")
        sys.exit(1)
    
    # Check if executable was created
    exe_path = Path('dist/attendance_report.exe')
    if exe_path.exists():
        file_size = exe_path.stat().st_size / (1024 * 1024)  # MB
        print(f"\n📦 Executable created successfully!")
        print(f"   Location: {exe_path.absolute()}")
        print(f"   Size: {file_size:.1f} MB")
        
        # Create a simple test
        print("\n🧪 Testing executable...")
        test_cmd = f'{exe_path} --help'
        if run_command(test_cmd, 'Testing help command'):
            print("✅ Executable test passed!")
        
        # Create usage instructions
        instructions = f"""
📋 USAGE INSTRUCTIONS
==================

The executable has been created at: {exe_path.absolute()}

Basic Usage:
    attendance_report.exe --class_id=1 --month=9 --year=2025
    attendance_report.exe --class_id=1 --start_date=2025-09-01 --end_date=2025-09-30
    attendance_report.exe --class_id=1 --month=9 --year=2025 --format=pdf

Options:
    --class_id      : Class ID to generate report for (required)
    --month         : Month (1-12, use with --year)
    --year          : Year (required with --month)
    --start_date    : Start date (YYYY-MM-DD format)
    --end_date      : End date (YYYY-MM-DD format, use with --start_date)
    --format        : Output format: csv or pdf (default: csv)
    --output        : Custom output filename (without extension)
    
Database Options:
    --host          : MySQL host (default: 127.0.0.1)
    --port          : MySQL port (default: 3306)
    --user          : MySQL username (default: root)
    --password      : MySQL password (default: empty)
    --database      : Database name (default: attendance_tracker)

Examples:
    # Generate CSV report for September 2025
    attendance_report.exe --class_id=1 --month=9 --year=2025
    
    # Generate PDF report for custom date range
    attendance_report.exe --class_id=1 --start_date=2025-09-01 --end_date=2025-09-30 --format=pdf
    
    # Generate report with custom database settings
    attendance_report.exe --class_id=1 --month=9 --year=2025 --host=localhost --user=myuser --password=mypass

Requirements:
    - XAMPP with MySQL running
    - attendance_tracker database with data
    - Network access to MySQL server
        """
        
        # Save instructions to file
        with open('dist/USAGE_INSTRUCTIONS.txt', 'w') as f:
            f.write(instructions)
        
        print(instructions)
        
        print(f"\n🎉 Build process completed!")
        print(f"📁 All files are in the 'dist' directory")
        print(f"📄 Usage instructions saved to: dist/USAGE_INSTRUCTIONS.txt")
        
    else:
        print("❌ Executable not found after build")
        sys.exit(1)

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Build process cancelled by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error during build: {e}")
        sys.exit(1)
