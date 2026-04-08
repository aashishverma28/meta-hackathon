import random

class TrafficEnv:
    def __init__(self):
        self.lanes = ['A', 'B', 'C', 'D']
        self.max_capacity = 10
        self.reset()

    def reset(self):
        self.densities = {lane: random.randint(1, 4) for lane in self.lanes}
        self.active_green = 'A'
        self.step_count = 0
        self.total_reward = 0.0
        self.last_reward = 0.0
        return self.get_state()

    def step(self, action=None):
        if action and action in self.lanes:
            self.active_green = action
        elif not action:
            # RL simple heuristic: pick lane with most cars
            self.active_green = max(self.densities, key=self.densities.get)

        # Process traffic
        reward = 0.0
        
        # Cars leave the green lane
        if self.densities[self.active_green] > 0:
            departing = min(3, self.densities[self.active_green])
            self.densities[self.active_green] -= departing
            reward += departing * 0.5  # Positive reward for throughput

        # Penalize for waiting cars in all red lanes
        for lane in self.lanes:
            if lane != self.active_green:
                reward -= self.densities[lane] * 0.1  # Wait time penalty

        # Randomly spawn new cars
        for lane in self.lanes:
            # 40% chance for 1-3 cars to arrive
            if random.random() < 0.4:
                arriving = random.randint(1, 3)
                self.densities[lane] = min(self.max_capacity, self.densities[lane] + arriving)

        self.last_reward = round(reward, 2)
        self.total_reward = round(self.total_reward + reward, 2)
        self.step_count += 1

        return self.get_state()

    def get_state(self):
        return {
            'step': self.step_count,
            'reward': self.last_reward,
            'total_reward': self.total_reward,
            'green_lane': self.active_green,
            'densities': self.densities,
            'max_capacity': self.max_capacity,
            'total_density': sum(self.densities.values())
        }

# Global environment instance
env = TrafficEnv()
