"""WSGI entry point for PythonAnywhere and other WSGI hosts.

PythonAnywhere: in the Web tab, edit the WSGI configuration file so it
imports `application` from this project, e.g.:

    import sys
    sys.path.insert(0, "/home/YOUR_USERNAME/christmas-pixel-website")
    from wsgi import application
"""

from app import application  # noqa: F401
