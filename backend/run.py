import os
from app import create_app

env_name = os.getenv('FLASK_ENV', 'development')
app = create_app(env_name)

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    host = os.getenv('HOST', '0.0.0.0')
    debug = os.getenv('FLASK_DEBUG', 'True').lower() in ['true', '1']
    print(f"================================================================")
    print(f" Cloud-Based Faculty Leave Management System Backend API")
    print(f" Running at: http://127.0.0.1:{port} (bound to {host})")
    print(f" Health check: http://127.0.0.1:{port}/api/health")
    print(f"================================================================")
    app.run(host=host, port=port, debug=debug)
