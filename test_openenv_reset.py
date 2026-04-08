import requests

def trigger_reset():
    """
    Sends a POST request to the local Flask application to trigger
    the environment reset.
    """
    url = "http://localhost:5000/api/reset"
    
    try:
        response = requests.post(url)
        
        if response.status_code == 200:
            print("OpenEnv Reset (POST OK)")
            print("Current State:", response.json())
        else:
            print(f"Failed to reset. HTTP Status: {response.status_code}")
            print(response.text)
            
    except requests.exceptions.ConnectionError:
        print("Error: Could not connect to the server. Make sure app.py is running on port 5000.")

if __name__ == "__main__":
    trigger_reset()
