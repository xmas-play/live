"""Passenger entry point for cPanel 'Setup Python App' hosting.

In cPanel: create a Python app, upload these files into the app folder,
set the application startup file to passenger_wsgi.py and the entry
point to `application`, then restart the app.
"""

from app import application  # noqa: F401
