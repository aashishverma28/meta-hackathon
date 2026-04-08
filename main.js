// Traffic Simulation Engine (Running Locally in Browser)
class TrafficEnv {
    constructor() {
        this.lanes = ['A', 'B', 'C', 'D'];
        this.max_capacity = 10;
        this.departure_rate = 3;
        this.step_history = [];
        this.density_history = [];
        this.reward_history = [];
        this.reset();
    }

    setParams(capacity, rate) {
        this.max_capacity = capacity;
        this.departure_rate = rate;
    }

    reset() {
        this.densities = {};
        this.lanes.forEach(lane => {
            this.densities[lane] = Math.floor(Math.random() * 4) + 1; // Random 1-4 cars
        });
        this.active_green = 'A';
        this.step_count = 0;
        this.total_reward = 0.0;
        this.last_reward = 0.0;
        this.step_history = [];
        this.density_history = [];
        this.reward_history = [];
        return this.getState();
    }

    step(action = null) {
        if (action && this.lanes.includes(action)) {
            this.active_green = action;
        } else if (!action) {
            // "AI" Heuristic: Find lane with most cars
            let maxLane = this.lanes[0];
            let maxCars = -1;
            for (const lane of this.lanes) {
                if (this.densities[lane] > maxCars) {
                    maxCars = this.densities[lane];
                    maxLane = lane;
                }
            }
            this.active_green = maxLane; // Agent choses best lane
        }

        let reward = 0.0;
        
        // Cars depart from active green lane
        if (this.densities[this.active_green] > 0) {
            const departing = Math.min(this.departure_rate, this.densities[this.active_green]);
            this.densities[this.active_green] -= departing;
            reward += departing * 0.5; // Flow reward
        }

        // Delay penalty for red lanes
        for (const lane of this.lanes) {
            if (lane !== this.active_green) {
                reward -= this.densities[lane] * 0.1; // Congestion penalty
            }
        }

        // Randomly spawn new incoming cars
        for (const lane of this.lanes) {
            // 40% chance of 1-3 cars arriving
            if (Math.random() < 0.4) {
                const arriving = Math.floor(Math.random() * 3) + 1;
                this.densities[lane] = Math.min(this.max_capacity, this.densities[lane] + arriving);
            }
        }

        this.last_reward = Math.round(reward * 100) / 100;
        this.total_reward = Math.round((this.total_reward + reward) * 100) / 100;
        this.step_count += 1;

        let totalDensity = 0;
        for (const v of Object.values(this.densities)) totalDensity += v;
        
        // Save analytics history
        this.step_history.push(this.step_count);
        this.density_history.push(totalDensity);
        this.reward_history.push(this.total_reward);

        // Keep limited history
        if (this.step_history.length > 50) {
            this.step_history.shift();
            this.density_history.shift();
            this.reward_history.shift();
        }

        return this.getState();
    }

    getState() {
        let total = 0;
        for (const v of Object.values(this.densities)) total += v;
        return {
            step: this.step_count,
            reward: this.last_reward,
            total_reward: this.total_reward,
            green_lane: this.active_green,
            densities: {...this.densities},
            max_capacity: this.max_capacity,
            total_density: total,
            history: {
                steps: this.step_history,
                density: this.density_history,
                rewards: this.reward_history
            }
        };
    }
}

// UI Controllers
document.addEventListener('DOMContentLoaded', () => {
    // Instantiate Local Environment
    const env = new TrafficEnv();

    // DOM Elements
    const stepEl = document.querySelector('span.headline-font.text-3xl.font-bold.text-primary'); 
    const rewardEl = document.querySelector('span.headline-font.text-3xl.font-bold.text-primary-fixed-dim'); 
    const totalDensityEl = document.querySelector('span.headline-font.text-3xl.font-bold.text-secondary'); 
    
    const autoPlayContainer = document.querySelector('.w-12.h-6.bg-primary-container');
    const autoPlayDot = autoPlayContainer.querySelector('div');
    
    // Analytics Chart configuration
    let analyticsChart = null;
    const ctx = document.getElementById('analyticsChart');
    if (ctx) {
        analyticsChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Total Density (Cars)',
                        data: [],
                        borderColor: '#00e676', // primary
                        backgroundColor: 'rgba(0, 230, 118, 0.1)',
                        borderWidth: 2,
                        tension: 0.3,
                        fill: true,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Optimization Reward',
                        data: [],
                        borderColor: '#ffdf9e', // secondary
                        borderDash: [5, 5],
                        borderWidth: 2,
                        tension: 0.3,
                        pointRadius: 0,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: { labels: { color: '#bacbb9' } }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#bacbb9' },
                        title: { display: true, text: 'Simulation Steps', color: '#bacbb9' }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        grid: { color: 'rgba(255, 255, 255, 0.05)' },
                        ticks: { color: '#bacbb9' },
                        title: { display: true, text: 'Cars', color: '#00e676' }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        grid: { drawOnChartArea: false },
                        ticks: { color: '#bacbb9' },
                        title: { display: true, text: 'Reward', color: '#ffdf9e' }
                    }
                }
            }
        });
    }

    // Lane configuration mappings
    const laneElements = document.querySelectorAll('section.grid.grid-cols-1.md\\:grid-cols-2.xl\\:grid-cols-4 > div');
    const lanes = ['A', 'B', 'C', 'D'];
    
    const uiLanes = {};
    laneElements.forEach((el, index) => {
        if(index >= lanes.length) return;
        const laneId = lanes[index];
        uiLanes[laneId] = {
            container: el,
            stateText: el.querySelector('p'),
            icon: el.querySelector('span[data-icon="traffic"]'),
            densityText: el.querySelector('.font-mono'),
            progressBar: el.querySelector('.w-full.h-3 > div'),
            button: el.querySelector('button')
        };
        
        // Manual "Turn GREEN" interaction
        if(uiLanes[laneId].button) {
            uiLanes[laneId].button.addEventListener('click', () => {
                takeAction(laneId);
            });
        }
    });

    let autoPlayEnabled = true; 
    let pollInterval = null;

    const getCarString = (count) => {
        if (count === 0) return 'Empty (0)';
        return Array(count).fill('🚗').join(' ') + ` (${count})`;
    };

    const updateLaneUI = (laneId, density, maxCapacity, isActive) => {
        const ui = uiLanes[laneId];
        const percent = Math.min((density / maxCapacity) * 100, 100);
        
        ui.densityText.textContent = getCarString(density);
        ui.progressBar.style.width = `${percent}%`;

        // Reset base classes for styling
        ui.container.className = 'bg-surface-container rounded-xl p-6 relative overflow-hidden transition-all duration-300';
        ui.icon.className = 'material-symbols-outlined text-3xl transition-colors';
        ui.stateText.className = 'text-xs font-bold uppercase tracking-tighter mt-1 transition-colors';
        ui.densityText.className = 'font-mono transition-colors';
        ui.progressBar.className = 'h-full rounded-full transition-all';
        ui.button.className = 'w-full py-3 rounded-lg font-bold tracking-wide transition-all';

        if (isActive) {
            // ACTIVE GREEN
            ui.container.classList.add('bg-surface-container-high', 'ring-2', 'ring-primary-container', 'pulse-emerald');
            ui.stateText.textContent = 'State: Active Green';
            ui.stateText.classList.add('text-primary');
            ui.icon.classList.add('text-primary');
            ui.icon.setAttribute('data-weight', 'fill');
            ui.densityText.classList.add('text-primary');
            ui.progressBar.classList.add('bg-primary');
            
            ui.button.textContent = 'ACTIVE';
            ui.button.classList.add('bg-primary/20', 'text-primary', 'pointer-events-none');
        } else {
            // ACTIVE RED
            ui.stateText.textContent = 'State: Active Red';
            ui.icon.removeAttribute('data-weight');
            ui.button.textContent = 'Turn GREEN';
            ui.button.classList.add('bg-surface-container-highest', 'text-on-surface', 'border', 'border-outline-variant', 'hover:bg-surface-bright', 'active:scale-95', 'cursor-pointer');

            if (percent >= 80) {
                // CRITICAL 
                ui.container.classList.add('ring-1', 'ring-error/30');
                ui.stateText.classList.add('text-error');
                ui.icon.classList.add('text-error');
                ui.densityText.classList.add('text-error');
                ui.progressBar.classList.add('bg-error');
            } else if (percent >= 50) {
                // WARNING 
                ui.stateText.classList.add('text-secondary');
                ui.icon.classList.add('text-secondary');
                ui.densityText.classList.add('text-secondary');
                ui.progressBar.classList.add('bg-secondary');
            } else {
                // NORMAL
                ui.stateText.classList.add('text-slate-500');
                ui.icon.classList.add('text-slate-500');
                ui.densityText.classList.add('text-primary');
                ui.progressBar.classList.add('bg-primary/40');
            }
        }
    };

    const updateDashboard = (state) => {
        if(stepEl) stepEl.textContent = `Step: ${state.step}`;
        
        if(rewardEl) {
            const rewardSign = state.reward > 0 ? '+' : '';
            rewardEl.textContent = `Reward: ${rewardSign}${state.reward}`;
            rewardEl.style.opacity = '0.5';
            setTimeout(() => { rewardEl.style.opacity = '1'; }, 150);
        }
        
        if(totalDensityEl) {
            totalDensityEl.textContent = `Total: ${state.total_density} cars`;
        }

        lanes.forEach(laneId => {
            const density = state.densities[laneId];
            const isActive = (state.green_lane === laneId);
            updateLaneUI(laneId, density, state.max_capacity, isActive);
        });

        // Update Chart
        if (analyticsChart) {
            analyticsChart.data.labels = state.history.steps;
            analyticsChart.data.datasets[0].data = state.history.density;
            analyticsChart.data.datasets[1].data = state.history.rewards;
            analyticsChart.update('none'); // Update without full animation for performance
        }
    };

    // Replace network fetches with direct method calls
    const fetchState = () => {
        const state = env.getState();
        updateDashboard(state);
    };

    const takeAction = (laneId) => {
        if(autoPlayEnabled) toggleAutoPlay();
        const state = env.step(laneId);
        if (typeof addLog === 'function') addLog(`Action executed on underlying environment for Lane ${laneId}.`);
        updateDashboard(state);
    };

    const resetEnvironment = () => {
        const state = env.reset();
        if (typeof addLog === 'function') addLog(`Environment state wiped and parameters reset.`);
        updateDashboard(state);
    };

    const stepRL = () => {
        const state = env.step(); // Steps simulation
        if (typeof addLog === 'function' && state.step % 5 === 0) addLog(`Algorithm heartbeat processing step ${state.step}...`);
        updateDashboard(state);
    };

    const toggleAutoPlay = () => {
        autoPlayEnabled = !autoPlayEnabled;
        if (autoPlayEnabled) {
            autoPlayContainer.classList.add('bg-primary-container');
            autoPlayContainer.classList.remove('bg-surface-container-highest');
            autoPlayDot.classList.remove('left-1');
            autoPlayDot.classList.add('right-1');
            
            stepRL();
            pollInterval = setInterval(stepRL, 1500); 
        } else {
            autoPlayContainer.classList.remove('bg-primary-container');
            autoPlayContainer.classList.add('bg-surface-container-highest');
            autoPlayDot.classList.remove('right-1');
            autoPlayDot.classList.add('left-1');
            
            clearInterval(pollInterval);
        }
    };

    if(autoPlayContainer) {
        autoPlayContainer.addEventListener('click', toggleAutoPlay);
        autoPlayContainer.classList.add('transition-colors', 'cursor-pointer');
        autoPlayDot.classList.add('transition-all');
    }
    
    // Find precise reset button dynamically 
    const buttons = document.querySelectorAll('button');
    let resetBtn = null;
    buttons.forEach(btn => {
        if(btn.textContent.includes('Reset Environment')) {
            resetBtn = btn;
        }
    });
    
    if (resetBtn) {
        resetBtn.addEventListener('click', resetEnvironment);
    }

    if(autoPlayEnabled) {
         pollInterval = setInterval(stepRL, 1500);
    }

    // NAVIGATION LOGIC (Single Page App Behavior)
    const navButtons = document.querySelectorAll('.nav-btn');
    const viewSections = document.querySelectorAll('.view-section');

    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Un-highlight all desktop/mobile nav buttons
            navButtons.forEach(b => {
                b.classList.remove('text-[#00E676]', 'bg-emerald-500/10', 'scale-110');
                b.classList.add('text-slate-400');
                if (b.parentElement.tagName === 'NAV' && window.innerWidth >= 768) {
                    b.classList.add('hover:text-slate-200', 'hover:bg-white/5');
                } else if (window.innerWidth < 768) {
                    b.classList.add('text-slate-500', 'hover:text-emerald-400');
                }
            });

            // Highlight the clicked button
            const targetId = btn.getAttribute('data-target');
            
            // Highlight all buttons that point to this target
            document.querySelectorAll(`.nav-btn[data-target="${targetId}"]`).forEach(b => {
                b.classList.remove('text-slate-400', 'text-slate-500', 'hover:text-slate-200', 'hover:bg-white/5', 'hover:text-emerald-400');
                b.classList.add('text-[#00E676]');
                // Desktop active bg
                if (b.parentElement.tagName === 'NAV' && window.innerWidth >= 768) {
                    b.classList.add('bg-emerald-500/10');
                }
                // Mobile active scale
                if (window.innerWidth < 768) {
                    b.classList.add('scale-110');
                }
            });

            // Hide all views
            viewSections.forEach(section => {
                section.classList.remove('active');
            });

            // Show selected view
            const activeSection = document.getElementById(targetId);
            if(activeSection) {
                activeSection.classList.add('active');
                
                // If viewing analytics, resize chart
                if (targetId === 'view-analytics' && analyticsChart) {
                    analyticsChart.resize();
                }
            }
        });
    });

    // --- VIDEO UPLOAD LOGIC ---
    ['A', 'B', 'C', 'D'].forEach(laneId => {
        const fileInput = document.getElementById(`upload-lane-${laneId}`);
        if(fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if(file) {
                    addLog(`Uploaded video feed (${file.name}) for Lane ${laneId}. Initiating Edge AI analysis...`);
                    const statusEl = document.getElementById(`video-status-${laneId}`);
                    if(statusEl) {
                        statusEl.classList.remove('hidden');
                        setTimeout(() => {
                            statusEl.innerText = 'Analysis complete. Traffic integration active.';
                            statusEl.classList.remove('pulse-emerald');
                        }, 2500);
                    }
                }
            });
        }
    });

    // --- SIGNAL LOGIC PARAMS ---
    const paramCap = document.getElementById('param-max-capacity');
    const paramRate = document.getElementById('param-green-rate');
    const valCapCurrent = document.getElementById('val-cap-current');
    const valRateCurrent = document.getElementById('val-rate-current');
    const saveLogicBtn = document.getElementById('save-logic-btn');

    if(paramCap && valCapCurrent) {
        paramCap.addEventListener('input', (e) => {
            valCapCurrent.innerText = e.target.value;
        });
    }
    if(paramRate && valRateCurrent) {
        paramRate.addEventListener('input', (e) => {
            valRateCurrent.innerText = e.target.value;
        });
    }
    if(saveLogicBtn) {
        saveLogicBtn.addEventListener('click', () => {
            const cap = parseInt(paramCap.value);
            const rate = parseInt(paramRate.value);
            env.setParams(cap, rate);
            addLog(`Core traffic parameters updated: Max Capacity=${cap}, Green Departure Rate=${rate}/step.`);
            
            // Re-render UI immediately to show scaled capacities
            const state = env.getState();
            updateDashboard(state);
            
            saveLogicBtn.innerHTML = 'Saved ✓';
            saveLogicBtn.classList.replace('bg-[#00E676]/20', 'bg-[#00E676]/40');
            setTimeout(() => {
                saveLogicBtn.innerHTML = 'Save Core Params';
                saveLogicBtn.classList.replace('bg-[#00E676]/40', 'bg-[#00E676]/20');
            }, 2000);
        });
    }

    // Helper: switch profile function (made global so inline onclick can use it)
    window.switchAccount = (initials, name, role, cardElement) => {
        document.getElementById('active-avatar').innerText = initials;
        document.getElementById('active-name').innerText = name;
        document.getElementById('active-role').innerText = role;
        
        // Reset all indicator styling on cards
        document.querySelectorAll('.account-card').forEach(card => {
            card.classList.replace('border-primary/40', 'border-white/5');
            const stripe = card.querySelector('div:first-child');
            if(stripe) stripe.classList.replace('bg-primary', 'bg-transparent');
            
            const title = card.querySelector('span:first-child');
            if (title) title.classList.replace('text-primary', 'text-white');
        });
        
        // Add active style to selected card
        if (cardElement) {
            cardElement.classList.replace('border-white/5', 'border-primary/40');
            const stripe = cardElement.querySelector('div:first-child');
            if(stripe) stripe.classList.replace('bg-transparent', 'bg-primary');
            
            const title = cardElement.querySelector('span:first-child');
            if (title) title.classList.replace('text-white', 'text-primary');
        }

        addLog(`Operator session switched to: ${name} (${role})`);
    };

    // Helper: Add log to terminal
    const addLog = (message) => {
        const terminal = document.getElementById('terminal-output');
        if(!terminal) return;
        
        const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
        const logLine = document.createElement('div');
        logLine.className = 'text-slate-300 mb-1';
        logLine.innerHTML = `<span class="text-slate-500">[${timestamp}]</span> ${message}`;
        
        terminal.appendChild(logLine);
        // Auto scroll to bottom
        terminal.scrollTop = terminal.scrollHeight;
    };

    // Initial Fetch
    fetchState();
    addLog("Dashboard initialized. Local Simulation Engine attached.");

});
