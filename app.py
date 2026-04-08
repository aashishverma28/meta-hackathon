from flask import Flask, jsonify, request, send_from_directory
from traffic_env import env
import os

app = Flask(__name__, static_folder='.')

@app.route('/')
def index():
    return send_from_directory('.', 'dashboard.html')

@app.route('/main.js')
def serve_js():
    return send_from_directory('.', 'main.js')

@app.route('/api/state', methods=['GET'])
def get_state():
    return jsonify(env.get_state())

@app.route('/api/step', methods=['POST'])
def step_env():
    # RL agent steps the environment automatically
    state = env.step()
    return jsonify(state)

@app.route('/api/action', methods=['POST'])
def take_action():
    # Manual intervention: step environment turning specific lane green
    data = request.json
    lane = data.get('lane')
    if lane in env.lanes:
        state = env.step(action=lane)
        return jsonify(state)
    return jsonify({"error": "Invalid lane"}), 400

@app.route('/api/reset', methods=['POST'])
def reset_env():
    state = env.reset()
    return jsonify(state)

if __name__ == '__main__':
    # Run the Flask app on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
