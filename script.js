/* =====================================================
   SWIPE NAVIGATION APPLICATION
   ===================================================== */

/* --------------- MAIN NAVIGATION CLASS --------------- */
class TabNavigator {
    constructor() {
        this.currentTab = 0; // 0 = home, 1 = tasks
        this.contentContainer = document.querySelector('.content-container');
        this.tabButtons = document.querySelectorAll('.tab-btn');
        this.indicatorDots = document.querySelectorAll('.indicator-dot');
        
        // Touch/swipe variables
        this.startX = 0;
        this.startY = 0;
        this.currentX = 0;
        this.currentY = 0;
        this.isDragging = false;
        this.hasStarted = false;
        
        this.init();
        this.createMovingUnderline();
    }
    
    createMovingUnderline() {
        // Remove existing pseudo-element underlines and create a moving one
        const tabNav = document.querySelector('.tab-nav');
        const underline = document.createElement('div');
        underline.className = 'moving-underline';
        tabNav.appendChild(underline);
        
        // Add CSS for the moving underline
        const style = document.createElement('style');
        style.textContent = `
            .moving-underline {
                position: absolute;
                bottom: 8px;
                height: 3px;
                background: white;
                border-radius: 2px;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                width: 60px;
                left: calc(25% - 30px);
            }
            .moving-underline.show-tasks {
                left: calc(75% - 30px);
            }
            .tab-btn::after {
                display: none !important;
            }
        `;
        document.head.appendChild(style);
        
        this.underline = underline;
    }
    
    init() {
        // Tab button click events
        this.tabButtons.forEach((btn, index) => {
            btn.addEventListener('click', () => this.switchToTab(index));
        });
        
        // Touch events for swipe navigation
        this.contentContainer.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: true });
        this.contentContainer.addEventListener('touchmove', (e) => this.handleTouchMove(e), { passive: false });
        this.contentContainer.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: true });
        
        // Mouse events for desktop testing
        this.contentContainer.addEventListener('mousedown', (e) => this.handleMouseStart(e));
        this.contentContainer.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.contentContainer.addEventListener('mouseup', (e) => this.handleMouseEnd(e));
        this.contentContainer.addEventListener('mouseleave', (e) => this.handleMouseEnd(e));
        
        // Prevent context menu on long press
        this.contentContainer.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Initialize task manager
        this.taskManager = new TaskManager();
    }
    
    handleTouchStart(e) {
        // Check if navigation is locked (e.g., during task input)
        if (window.navigationLocked) {
            return;
        }
        this.startInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
    
    handleTouchMove(e) {
        if (!this.hasStarted) return;
        
        if (e.touches[0]) {
            const currentX = e.touches[0].clientX;
            const currentY = e.touches[0].clientY;
            
            const deltaX = Math.abs(currentX - this.startX);
            const deltaY = Math.abs(currentY - this.startY);
            
            // Only prevent default (and thus scrolling) if we're doing horizontal swipe
            // and horizontal movement is greater than vertical movement
            if (deltaX > 15 && deltaX > deltaY) {
                e.preventDefault(); // Prevent scrolling only during horizontal swipe
                this.updateInteraction(currentX, currentY);
            } else if (deltaY > deltaX && deltaY > 15) {
                // Allow vertical scrolling, don't call updateInteraction
                return;
            } else if (deltaX > 5 || deltaY > 5) {
                // Small movements, update interaction but don't prevent default yet
                this.updateInteraction(currentX, currentY);
            }
        }
    }
    
    handleTouchEnd(e) {
        this.endInteraction();
    }
    
    handleMouseStart(e) {
        // Check if navigation is locked (e.g., during task input)
        if (window.navigationLocked) {
            return;
        }
        this.startInteraction(e.clientX, e.clientY);
    }
    
    handleMouseMove(e) {
        if (this.isDragging) {
            e.preventDefault();
            this.updateInteraction(e.clientX, e.clientY);
        }
    }
    
    handleMouseEnd(e) {
        this.endInteraction();
    }
    
    startInteraction(x, y) {
        this.startX = x;
        this.startY = y;
        this.currentX = x;
        this.currentY = y;
        this.isDragging = false;
        this.hasStarted = true;
        
        this.contentContainer.classList.add('touching');
    }
    
    updateInteraction(x, y) {
        if (!this.hasStarted) return;
        
        this.currentX = x;
        this.currentY = y;
        
        const deltaX = this.currentX - this.startX;
        const deltaY = Math.abs(this.currentY - this.startY);
        const absDeltaX = Math.abs(deltaX);
        
        // Only start dragging if horizontal movement is significantly greater than vertical
        // and we've moved enough to be confident it's a swipe gesture
        if (absDeltaX > 20 && absDeltaX > deltaY * 1.5) {
            this.isDragging = true;
            
            // Show visual feedback during drag but keep it minimal
            let baseTransform = this.currentTab * -50;
            let dragOffset = (deltaX / window.innerWidth) * 30; // Reduced visual movement
            
            // Limit visual feedback
            let newTransform = baseTransform + dragOffset;
            newTransform = Math.max(-60, Math.min(10, newTransform));
            
            this.contentContainer.style.transform = `translateX(${newTransform}%)`;
        }
    }
    
    updateUnderlinePosition(contentTransform) {
        if (!this.underline) return;
        
        // Calculate underline position based on content transform
        // contentTransform: 0% = home, -50% = tasks
        const progress = Math.max(0, Math.min(1, -contentTransform / 50));
        const startPos = 25; // 25% for home (center of first tab)
        const endPos = 75;   // 75% for tasks (center of second tab)
        const currentPos = startPos + (endPos - startPos) * progress;
        
        this.underline.style.left = `calc(${currentPos}% - 30px)`;
    }
    
    endInteraction() {
        if (!this.hasStarted) return;
        
        this.contentContainer.classList.remove('touching');
        
        if (this.isDragging) {
            const deltaX = this.currentX - this.startX;
            
            // Simple logic: left swipe = tasks, right swipe = home
            if (deltaX < -20) {
                // Swiped left - go to Tasks
                this.switchToTab(1);
            } else if (deltaX > 20) {
                // Swiped right - go to Home
                this.switchToTab(0);
            } else {
                // Small movement - stay on current tab
                this.switchToTab(this.currentTab);
            }
        } else {
            // No dragging - ensure we're on proper tab
            this.switchToTab(this.currentTab);
        }
        
        // Reset interaction state
        this.isDragging = false;
        this.hasStarted = false;
    }
    
    switchToTab(tabIndex) {
        // Ensure valid tab (0 = Home, 1 = Tasks)
        if (tabIndex !== 0 && tabIndex !== 1) return;
        
        this.currentTab = tabIndex;
        
        // IMMEDIATELY snap to exact position
        if (tabIndex === 0) {
            this.contentContainer.style.transform = 'translateX(0%)';
        } else {
            this.contentContainer.style.transform = 'translateX(-50%)';
        }
        
        // Update UI elements
        this.tabButtons.forEach((btn, index) => {
            btn.classList.toggle('active', index === this.currentTab);
        });
        
        this.indicatorDots.forEach((dot, index) => {
            dot.classList.toggle('active', index === this.currentTab);
        });
        
        // Update underline
        if (this.underline) {
            if (this.currentTab === 0) {
                this.underline.classList.remove('show-tasks');
            } else {
                this.underline.classList.add('show-tasks');
            }
        }
        
        document.body.className = this.currentTab === 0 ? 'home-active' : 'tasks-active';
    }
}

/* --------------- WEEKLY SWIPE NAVIGATION --------------- */
function setupWeeklySwipeNavigation() {
    const weeklyArea = document.getElementById('weekly-tasks');
    const weeklyHeader = document.getElementById('current-day').parentElement;
    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let deltaY = 0;
    let isWeeklySwipe = false;
    let swipeStartedInWeekly = false;
    
    // Function to check if touch started in weekly area
    function isInWeeklyArea(target) {
        return weeklyArea.contains(target) || weeklyHeader.contains(target);
    }
    
    // Add visual feedback
    function addSwipeClass() {
        weeklyArea.classList.add('swiping');
    }
    
    function removeSwipeClass() {
        weeklyArea.classList.remove('swiping');
    }
    
    // Touch events for mobile - attach directly to weekly area
    weeklyArea.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isWeeklySwipe = false;
        swipeStartedInWeekly = true;
        e.stopPropagation(); // Prevent main app from detecting this event
    }, { passive: true });
    
    weeklyArea.addEventListener('touchmove', (e) => {
        if (!swipeStartedInWeekly || !startX || !startY) return;
        
        const touch = e.touches[0];
        deltaX = touch.clientX - startX;
        deltaY = touch.clientY - startY;
        
        const absDeltaX = Math.abs(deltaX);
        const absDeltaY = Math.abs(deltaY);
        
        // Only prevent default and trigger swipe if:
        // 1. Horizontal movement is greater than vertical movement
        // 2. Horizontal movement is significant enough
        // 3. This is clearly a horizontal gesture
        if (absDeltaX > absDeltaY && absDeltaX > 20 && absDeltaX > absDeltaY * 1.5) {
            isWeeklySwipe = true;
            addSwipeClass();
            e.preventDefault(); // Prevent scrolling only for horizontal swipes
            e.stopPropagation(); // Prevent main app swipe
        }
        // If it's clearly a vertical gesture, don't prevent default - allow scrolling
        else if (absDeltaY > absDeltaX && absDeltaY > 10) {
            // Reset swipe state to allow scrolling
            isWeeklySwipe = false;
            removeSwipeClass();
            // Don't call preventDefault() - allow vertical scrolling
        }
    }, { passive: false });
    
    weeklyArea.addEventListener('touchend', (e) => {
        if (swipeStartedInWeekly && isWeeklySwipe && Math.abs(deltaX) > 50) {
            if (deltaX > 0) {
                // Swipe right - go to previous day
                previousDay();
            } else {
                // Swipe left - go to next day  
                nextDay();
            }
            e.preventDefault(); // Prevent any other actions
            e.stopPropagation(); // Prevent main app from handling this
        }
        
        // Reset all variables
        removeSwipeClass();
        startX = 0;
        startY = 0;
        deltaX = 0;
        deltaY = 0;
        isWeeklySwipe = false;
        swipeStartedInWeekly = false;
    }, { passive: false });
    
    // Mouse events for desktop testing - attach directly to weekly area
    let mouseDown = false;
    
    weeklyArea.addEventListener('mousedown', (e) => {
        mouseDown = true;
        startX = e.clientX;
        startY = e.clientY;
        isWeeklySwipe = false;
        swipeStartedInWeekly = true;
        e.stopPropagation(); // Prevent main app from detecting this event
    });
    
    weeklyArea.addEventListener('mousemove', (e) => {
        if (!mouseDown || !swipeStartedInWeekly) return;
        
        deltaX = e.clientX - startX;
        deltaY = e.clientY - startY;
        
        if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 15) {
            isWeeklySwipe = true;
            addSwipeClass();
            e.preventDefault();
            e.stopPropagation();
        }
    });
    
    weeklyArea.addEventListener('mouseup', (e) => {
        if (mouseDown && swipeStartedInWeekly && isWeeklySwipe && Math.abs(deltaX) > 40) {
            if (deltaX > 0) {
                previousDay();
            } else {
                nextDay();
            }
            e.preventDefault();
            e.stopPropagation();
        }
        
        // Reset all variables
        removeSwipeClass();
        mouseDown = false;
        startX = 0;
        startY = 0;
        deltaX = 0;
        deltaY = 0;
        isWeeklySwipe = false;
        swipeStartedInWeekly = false;
    });
    
    // Prevent context menu on long press in weekly area
    weeklyArea.addEventListener('contextmenu', (e) => {
        e.preventDefault();
    });
    
    // Exit weekly selection mode when clicking outside
    document.addEventListener('click', (e) => {
        if (weeklySelectionMode) {
            // Check if click is outside weekly area and not on action bar
            const isClickInsideWeekly = weeklyArea.contains(e.target) || weeklyHeader.contains(e.target);
            const isClickOnActionBar = document.getElementById('weekly-action-bar').contains(e.target);
            
            if (!isClickInsideWeekly && !isClickOnActionBar) {
                exitWeeklySelectionMode();
            }
        }
    });
}

/* --------------- TO-DO TAB TASK MANAGER --------------- */
class TaskManager {
    constructor() {
        this.tasks = {
            today: [],
            others: []
        };
        this.customSections = []; // Store custom section names
        this.currentCategory = 'today';
        this.tapTimeout = null;
        this.lastTap = 0;
        this.creationType = 'task'; // 'task' or 'section'
        
        // Selection mode properties
        this.selectionMode = false;
        this.selectedTask = null;
        this.longPressTimer = null;
        
        // Load tasks and custom sections from localStorage
        this.loadTasks();
        this.loadCustomSections();
        
        // Set up automatic cleanup of completed tasks
        this.setupMidnightCleanup();
        
        this.init();
    }
    
    // Custom confirmation modal
    showConfirmModal(title, message) {
        return new Promise((resolve) => {
            const modal = document.getElementById('confirm-modal');
            const titleEl = document.getElementById('confirm-title');
            const messageEl = document.getElementById('confirm-message');
            const cancelBtn = document.getElementById('confirm-cancel');
            const deleteBtn = document.getElementById('confirm-delete');
            
            titleEl.textContent = title;
            messageEl.textContent = message;
            
            modal.style.display = 'flex';
            
            const handleResponse = (confirmed) => {
                modal.style.display = 'none';
                resolve(confirmed);
            };
            
            // Remove any existing event listeners
            const newCancelBtn = cancelBtn.cloneNode(true);
            const newDeleteBtn = deleteBtn.cloneNode(true);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
            deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
            
            newCancelBtn.addEventListener('click', () => handleResponse(false));
            newDeleteBtn.addEventListener('click', () => handleResponse(true));
            
            // Close on outside click
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    handleResponse(false);
                }
            });
        });
    }
    
    loadTasks() {
        const savedTasks = localStorage.getItem('swipeNavTasks');
        if (savedTasks) {
            try {
                this.tasks = JSON.parse(savedTasks);
                console.log('Tasks loaded from localStorage:', this.tasks);
                
                // Ensure default sections exist
                if (!this.tasks.today) this.tasks.today = [];
                if (!this.tasks.others) this.tasks.others = [];
                
            } catch (error) {
                console.error('Error loading tasks:', error);
                // Reset to default if corrupted
                this.tasks = { today: [], others: [] };
            }
        } else {
            // Initialize with default sections if no saved data
            this.tasks = { today: [], others: [] };
            console.log('No saved tasks found, initializing with defaults');
        }
    }
    
    loadCustomSections() {
        const savedSections = localStorage.getItem('swipeNavCustomSections');
        if (savedSections) {
            try {
                this.customSections = JSON.parse(savedSections);
                console.log('Custom sections loaded from localStorage:', this.customSections);
                
                // Initialize task arrays for custom sections
                this.customSections.forEach(sectionName => {
                    if (!this.tasks[sectionName]) {
                        this.tasks[sectionName] = [];
                    }
                });
            } catch (error) {
                console.error('Error loading custom sections:', error);
                this.customSections = [];
            }
        }
    }
    
    saveCustomSections() {
        try {
            localStorage.setItem('swipeNavCustomSections', JSON.stringify(this.customSections));
            console.log('Custom sections saved to localStorage');
        } catch (error) {
            console.error('Error saving custom sections:', error);
        }
    }
    
    setupMidnightCleanup() {
        // Calculate time until next midnight
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        
        const timeUntilMidnight = tomorrow - now;
        
        // Set timeout for first cleanup at midnight
        setTimeout(() => {
            this.cleanupCompletedTasks();
            
            // Then set up daily cleanup (every 24 hours)
            setInterval(() => {
                this.cleanupCompletedTasks();
            }, 24 * 60 * 60 * 1000); // 24 hours in milliseconds
            
        }, timeUntilMidnight);
    }
    
    cleanupCompletedTasks() {
        let tasksRemoved = 0;
        let tasksMovedToToday = 0;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Clean up Today tasks (completed tasks without dates)
        const originalTodayLength = this.tasks.today.length;
        this.tasks.today = this.tasks.today.filter(task => !task.completed);
        tasksRemoved += originalTodayLength - this.tasks.today.length;
        
        // Process Others tasks
        const tasksToMoveToToday = [];
        const remainingOthersTasks = [];
        
        this.tasks.others.forEach(task => {
            if (task.date) {
                const taskDate = new Date(task.date);
                taskDate.setHours(0, 0, 0, 0);
                
                // If task date is today (what was tomorrow yesterday), move to Today
                if (taskDate.getTime() === today.getTime()) {
                    // Remove the date and move to Today section
                    const taskForToday = { ...task };
                    delete taskForToday.date;
                    tasksToMoveToToday.push(taskForToday);
                    tasksMovedToToday++;
                } else if (task.completed) {
                    // Keep completed tasks with future dates
                    remainingOthersTasks.push(task);
                } else {
                    // Keep uncompleted tasks with dates
                    remainingOthersTasks.push(task);
                }
            } else {
                // Tasks without dates - remove if completed
                if (!task.completed) {
                    remainingOthersTasks.push(task);
                } else {
                    tasksRemoved++;
                }
            }
        });
        
        // Update the tasks arrays
        this.tasks.others = remainingOthersTasks;
        this.tasks.today = [...this.tasks.today, ...tasksToMoveToToday];
        
        if (tasksRemoved > 0 || tasksMovedToToday > 0) {
            console.log(`Midnight cleanup: Removed ${tasksRemoved} completed tasks, moved ${tasksMovedToToday} tasks to Today`);
        }
        
        this.saveTasks();
        this.renderTasks();
    }
    
    // Section management methods
    async deleteSection(sectionKey, sectionName) {
        // Count tasks that will be deleted
        const taskCount = this.tasks[sectionKey] ? this.tasks[sectionKey].length : 0;
        const taskText = taskCount === 1 ? 'task' : 'tasks';
        
        // Confirm deletion with custom modal
        const title = 'Delete Section';
        const message = taskCount > 0 
            ? `Are you sure you want to delete the section "${sectionName}" and all ${taskCount} ${taskText} in it?`
            : `Are you sure you want to delete the section "${sectionName}"?`;
            
        const confirmDelete = await this.showConfirmModal(title, message);
        
        if (confirmDelete) {
            // Delete all tasks in the section
            if (this.tasks[sectionKey]) {
                delete this.tasks[sectionKey];
            }
            
            // Remove from custom sections
            const sectionIndex = this.customSections.indexOf(sectionName);
            if (sectionIndex !== -1) {
                this.customSections.splice(sectionIndex, 1);
            }
            
            this.saveCustomSections();
            this.saveTasks();
            this.renderTasks();
        }
    }
    
    saveTasks() {
        try {
            localStorage.setItem('swipeNavTasks', JSON.stringify(this.tasks));
            console.log('Tasks saved to localStorage');
        } catch (error) {
            console.error('Error saving tasks:', error);
        }
    }
    
    // Reset function to clear all data and start fresh
    resetApp() {
        console.log('Resetting app to default state...');
        localStorage.removeItem('swipeNavTasks');
        localStorage.removeItem('swipeNavCustomSections');
        
        this.tasks = { today: [], others: [] };
        this.customSections = [];
        this.currentCategory = 'today';
        
        this.saveTasks();
        this.saveCustomSections();
        this.renderTasks();
        
        console.log('App reset complete');
    }
    
    // Navigation locking methods
    lockNavigation() {
        window.navigationLocked = true;
        console.log('Navigation locked');
    }
    
    unlockNavigation() {
        window.navigationLocked = false;
        console.log('Navigation unlocked');
    }
    
    init() {
        // Modal elements
        this.modal = document.getElementById('task-modal');
        this.taskInput = document.getElementById('task-input');
        this.sectionInput = document.getElementById('section-input');
        this.dateInput = document.getElementById('task-date');
        this.dateContainer = document.getElementById('date-container');
        this.charCount = document.getElementById('char-count');
        this.sectionCharCount = document.getElementById('section-char-count');
        
        // Modal navigation elements
        this.creationTypeSelection = document.getElementById('creation-type-selection');
        this.taskCreationForm = document.getElementById('task-creation-form');
        this.sectionCreationForm = document.getElementById('section-creation-form');
        this.categorySelection = document.getElementById('category-selection');
        
        // Modal buttons - Type selection
        document.getElementById('cancel-creation').addEventListener('click', () => this.closeTaskModal());
        document.getElementById('continue-creation').addEventListener('click', () => this.continueToCreationForm());
        
        // Type buttons
        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectCreationType(e.target.dataset.type));
        });
        
        // Modal buttons - Task creation
        document.getElementById('back-to-type').addEventListener('click', () => this.backToTypeSelection());
        document.getElementById('create-task').addEventListener('click', () => this.createTask());
        
        // Modal buttons - Section creation  
        document.getElementById('back-to-type-section').addEventListener('click', () => this.backToTypeSelection());
        document.getElementById('create-section').addEventListener('click', () => this.createSection());
        
        // Category buttons
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectCategory(e.target.dataset.category));
        });
        
        // Input character counters
        this.taskInput.addEventListener('input', () => this.updateTaskCharCounter());
        this.sectionInput.addEventListener('input', () => this.updateSectionCharCounter());
        
        // Date input validation and auto-categorization
        this.dateInput.addEventListener('change', () => this.handleDateChange());
        
        // Set initial minimum date and update it when modal opens
        this.updateDateInputMin();
        
        // Modal overlay click to close
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.closeTaskModal();
        });
        
        // Enter key handlers
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.createTask();
        });
        this.sectionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.createSection();
        });
        
        // Action bar buttons
        document.getElementById('move-up').addEventListener('click', () => this.moveTaskUp());
        document.getElementById('move-down').addEventListener('click', () => this.moveTaskDown());
        document.getElementById('delete-task').addEventListener('click', () => this.deleteSelectedTask());
        document.getElementById('edit-task').addEventListener('click', () => this.editSelectedTask());
        
        this.renderTasks();
    }
    
    updateDateInputMin() {
        const today = new Date().toISOString().split('T')[0];
        this.dateInput.min = today;
        console.log('Updated date input min to:', today);
    }
    
    openCreationModal() {
        // Always update minimum date before showing modal
        this.updateDateInputMin();
        
        // Go directly to section creation only
        this.creationTypeSelection.style.display = 'none';
        this.taskCreationForm.style.display = 'none';
        this.sectionCreationForm.style.display = 'block';
        
        // Set type to section only
        this.creationType = 'section';
        
        this.modal.classList.add('show');
        
        // Focus on section input
        setTimeout(() => {
            this.sectionInput.focus();
        }, 100);
    }
    
    openSectionModal() {
        // Always update minimum date before showing modal
        this.updateDateInputMin();
        
        // Go directly to section creation, skip type selection
        this.creationTypeSelection.style.display = 'none';
        this.taskCreationForm.style.display = 'none';
        this.sectionCreationForm.style.display = 'block';
        
        this.creationType = 'section';
        
        this.modal.classList.add('show');
        
        // Focus on section input
        setTimeout(() => {
            this.sectionInput.focus();
        }, 100);
    }
    
    openTaskModal(sectionKey) {
        // Always update minimum date before showing modal
        this.updateDateInputMin();
        
        // Go directly to task creation for the specified section
        this.creationTypeSelection.style.display = 'none';
        this.taskCreationForm.style.display = 'block';
        this.sectionCreationForm.style.display = 'none';
        
        this.creationType = 'task';
        this.selectedCategory = sectionKey;
        this.currentCategory = sectionKey; // Fix: Also set currentCategory
        
        // Hide category selection since we know the section
        this.categorySelection.style.display = 'none';
        
        this.modal.classList.add('show');
        
        // Focus on task input
        setTimeout(() => {
            this.taskInput.focus();
        }, 100);
    }
    
    createInlineTask(sectionKey) {
        // Check if there's already an inline task being created
        const existingInline = document.querySelector('.inline-task-creating');
        if (existingInline) {
            // Focus on existing one instead of creating new
            const input = existingInline.querySelector('.inline-task-input');
            if (input) input.focus();
            return;
        }
        
        // Lock navigation when creating inline task for any section (daily, weekly, or to-do sections)
        this.lockNavigation();
        
        // For "others" section, show the date picker in header
        if (sectionKey === 'others') {
            this.showOthersDatePicker();
        }
        
        // Get the section container
        let sectionContainer;
        if (sectionKey === 'weekly') {
            sectionContainer = document.getElementById('weekly-tasks');
        } else {
            sectionContainer = document.getElementById(`${sectionKey}-tasks`);
        }
        if (!sectionContainer) return;
        
        // Remove "No tasks" message if present
        const noTasksDiv = sectionContainer.querySelector('.no-tasks');
        if (noTasksDiv) {
            noTasksDiv.style.display = 'none';
        }
        
        // Create inline task element
        const inlineTask = document.createElement('div');
        inlineTask.className = 'task-item inline-task-creating';
        
        // All sections now use the same simple input structure
        inlineTask.innerHTML = `
            <input type="text" class="inline-task-input" placeholder="Enter your task..." maxlength="100">
        `;
        
        // For daily and weekly tasks, insert at the bottom; for others, insert at the top
        if (sectionKey === 'daily' || sectionKey === 'weekly') {
            sectionContainer.appendChild(inlineTask);
        } else {
            sectionContainer.insertBefore(inlineTask, sectionContainer.firstChild);
        }
        
        // Get input
        const input = inlineTask.querySelector('.inline-task-input');
        
        // Find the + button for this section and rotate it to ×
        let addButton;
        if (sectionKey === 'daily') {
            addButton = document.getElementById('daily-add-btn');
        } else if (sectionKey === 'weekly') {
            addButton = document.getElementById('weekly-add-btn');
        } else {
            addButton = document.querySelector(`button[onclick="addTodoTask('${sectionKey}')"]`);
        }
        this.rotateAddButtonToCancel(addButton, sectionKey);
        
        // Focus on input
        setTimeout(() => input.focus(), 50);
        
        // Handle Enter key to save task
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                let dateValue = null;
                if (sectionKey === 'others') {
                    const othersDateInput = document.querySelector('.others-date-input');
                    dateValue = othersDateInput ? othersDateInput.value : null;
                }
                this.saveInlineTask(sectionKey, input.value.trim(), inlineTask, dateValue);
            } else if (e.key === 'Escape') {
                this.cancelInlineTask(inlineTask, sectionContainer, noTasksDiv, sectionKey);
            }
        });
        
        // Handle clicking outside to cancel
        const handleOutsideClick = (e) => {
            // Don't cancel if clicking on the date picker (for "others" section)
            const datePicker = document.querySelector('.others-date-picker');
            const isDatePickerClick = datePicker && datePicker.contains(e.target);
            
            if (!inlineTask.contains(e.target) && !addButton?.contains(e.target) && !isDatePickerClick) {
                this.cancelInlineTask(inlineTask, sectionContainer, noTasksDiv, sectionKey);
                document.removeEventListener('click', handleOutsideClick);
            }
        };
        setTimeout(() => document.addEventListener('click', handleOutsideClick), 100);
    }
    
    rotateAddButtonToCancel(addButton, sectionKey) {
        if (!addButton) return;
        
        // Rotate to × and change functionality
        addButton.style.transform = 'rotate(45deg)';
        addButton.innerHTML = '+'; // Keep the + but rotated it looks like ×
        
        // Store original onclick and replace with cancel function
        addButton.dataset.originalOnclick = addButton.getAttribute('onclick');
        addButton.setAttribute('onclick', `window.taskManager.cancelCurrentInlineTask('${sectionKey}')`);
    }
    
    rotateAddButtonToPlus(addButton) {
        if (!addButton) return;
        
        // Rotate back to + and restore functionality
        addButton.style.transform = 'rotate(0deg)';
        addButton.innerHTML = '+';
        
        // Restore original onclick
        const originalOnclick = addButton.dataset.originalOnclick;
        if (originalOnclick) {
            addButton.setAttribute('onclick', originalOnclick);
            addButton.removeAttribute('data-original-onclick');
        }
    }
    
    cancelCurrentInlineTask(sectionKey) {
        const inlineTask = document.querySelector('.inline-task-creating');
        const sectionContainer = document.getElementById(`${sectionKey}-tasks`);
        const noTasksDiv = sectionContainer?.querySelector('.no-tasks');
        
        if (inlineTask) {
            this.cancelInlineTask(inlineTask, sectionContainer, noTasksDiv, sectionKey);
        }
    }
    
    saveInlineTask(sectionKey, taskText, inlineElement, dateValue = null) {
        if (!taskText) {
            // If empty, cancel the creation
            const sectionContainer = sectionKey === 'weekly' 
                ? document.getElementById('weekly-tasks')
                : document.getElementById(`${sectionKey}-tasks`);
            const noTasksDiv = sectionContainer?.querySelector('.no-tasks');
            this.cancelInlineTask(inlineElement, sectionContainer, noTasksDiv, sectionKey);
            return;
        }
        
        // Create the task
        const task = {
            id: Date.now(),
            text: taskText,
            completed: false,
            category: sectionKey,
            createdAt: new Date().toISOString()
        };
        
        // For "others" section, add the date if provided
        if (sectionKey === 'others' && dateValue) {
            task.date = dateValue;
        }
        
        // Handle daily and weekly tasks specially (they use global variables)
        if (sectionKey === 'daily') {
            console.log('Saving daily task:', task);
            console.log('Current dailyTasks before:', dailyTasks);
            
            // Add to global dailyTasks array
            dailyTasks.push(task);
            window.dailyTasks = dailyTasks; // Keep window reference in sync
            
            console.log('Current dailyTasks after:', dailyTasks);
            
            // Rotate button back to +
            const addButton = document.getElementById('daily-add-btn');
            this.rotateAddButtonToPlus(addButton);
            
            // Unlock navigation for daily tasks
            this.unlockNavigation();
            
            // Save and re-render using global functions
            if (window.saveHomeTasks) {
                console.log('Calling saveHomeTasks');
                window.saveHomeTasks();
            }
            if (window.renderHomeTasks) {
                console.log('Calling renderHomeTasks');
                window.renderHomeTasks();
            }
        } else if (sectionKey === 'weekly') {
            console.log('Saving weekly task:', task);
            console.log('Current weeklyTasks before:', weeklyTasks);
            
            // Add to global weeklyTasks array for current day
            if (!weeklyTasks[currentDayIndex]) {
                weeklyTasks[currentDayIndex] = [];
            }
            weeklyTasks[currentDayIndex].push(task);
            localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
            
            console.log('Current weeklyTasks after:', weeklyTasks);
            
            // Rotate button back to +
            const addButton = document.getElementById('weekly-add-btn');
            this.rotateAddButtonToPlus(addButton);
            
            // Unlock navigation for weekly tasks
            this.unlockNavigation();
            
            // Re-render weekly tasks
            if (window.renderWeeklyHomeTasks) {
                console.log('Calling renderWeeklyHomeTasks');
                window.renderWeeklyHomeTasks();
            }
        } else {
            // Handle To-do tasks (existing logic)
            // Add to tasks array
            if (!this.tasks[sectionKey]) {
                this.tasks[sectionKey] = [];
            }
            this.tasks[sectionKey].push(task);
            
            // Rotate button back to +
            const addButton = document.querySelector(`button[onclick*="${sectionKey}"]`);
            this.rotateAddButtonToPlus(addButton);
            
            // Hide date picker for "others" section after saving
            if (sectionKey === 'others') {
                this.hideOthersDatePicker();
            }
            
            // Unlock navigation for to-do section tasks
            this.unlockNavigation();
            
            // Save and re-render
            this.saveTasks();
            this.renderTasks();
        }
    }
    
    cancelInlineTask(inlineElement, sectionContainer, noTasksDiv, sectionKey) {
        // Rotate button back to +
        let addButton;
        if (sectionKey === 'daily') {
            addButton = document.getElementById('daily-add-btn');
            // Unlock navigation for daily tasks
            this.unlockNavigation();
        } else if (sectionKey === 'weekly') {
            addButton = document.getElementById('weekly-add-btn');
            // Unlock navigation for weekly tasks
            this.unlockNavigation();
        } else {
            addButton = document.querySelector(`button[onclick*="${sectionKey}"]`);
            // Unlock navigation for to-do section tasks
            this.unlockNavigation();
            // Hide date picker for "others" section when canceling
            if (sectionKey === 'others') {
                this.hideOthersDatePicker();
            }
        }
        this.rotateAddButtonToPlus(addButton);
        
        // Remove the inline task element
        if (inlineElement && inlineElement.parentNode) {
            inlineElement.remove();
        }
        
        // Show "No tasks" message if section is empty
        if (sectionContainer && noTasksDiv) {
            const remainingTasks = sectionContainer.querySelectorAll('.task-item:not(.inline-task-creating)');
            if (remainingTasks.length === 0) {
                noTasksDiv.style.display = 'block';
            }
        }
    }

    closeTaskModal() {
        this.modal.classList.remove('show');
        
        // Reset all forms
        this.resetAllForms();
        
        // Reset editing state
        this.editingTaskId = null;
        this.editingTaskCategory = null;
    }
    
    resetAllForms() {
        // Reset task form
        this.taskInput.value = '';
        this.dateInput.value = '';
        this.updateTaskCharCounter();
        
        // Reset section form
        this.sectionInput.value = '';
        this.updateSectionCharCounter();
        
        // Reset category selection
        this.currentCategory = 'today';
        this.selectCategory('today');
        
        // Reset type selection
        this.creationType = 'task';
        this.selectCreationType('task');
    }
    
    selectCreationType(type) {
        this.creationType = type;
        
        // Update button states
        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === type);
        });
    }
    
    continueToCreationForm() {
        // Hide type selection
        this.creationTypeSelection.style.display = 'none';
        
        if (this.creationType === 'task') {
            // Show task creation form
            this.taskCreationForm.style.display = 'block';
            this.updateCategoryButtons();
            setTimeout(() => this.taskInput.focus(), 100);
        } else {
            // Show section creation form
            this.sectionCreationForm.style.display = 'block';
            setTimeout(() => this.sectionInput.focus(), 100);
        }
    }
    
    backToTypeSelection() {
        // Hide all forms
        this.taskCreationForm.style.display = 'none';
        this.sectionCreationForm.style.display = 'none';
        
        // Show type selection
        this.creationTypeSelection.style.display = 'block';
    }
    
    updateCategoryButtons() {
        // Clear existing category buttons
        this.categorySelection.innerHTML = '';
        
        // Add default sections
        const defaultSections = [
            { key: 'today', label: 'Today' },
            { key: 'others', label: 'Others' }
        ];
        
        // Add custom sections
        const allSections = [...defaultSections, ...this.customSections.map(name => ({
            key: name.toLowerCase().replace(/\s+/g, '-'),
            label: name
        }))];
        
        allSections.forEach((section, index) => {
            const btn = document.createElement('button');
            btn.className = 'category-btn' + (index === 0 ? ' active' : '');
            btn.dataset.category = section.key;
            btn.textContent = section.label;
            btn.addEventListener('click', (e) => this.selectCategory(e.target.dataset.category));
            this.categorySelection.appendChild(btn);
        });
    }
    
    createSection() {
        const sectionName = this.sectionInput.value.trim();
        if (!sectionName) return;
        
        // Check if section already exists
        if (this.customSections.includes(sectionName) || 
            sectionName.toLowerCase() === 'today' || 
            sectionName.toLowerCase() === 'others') {
            alert('Section already exists or uses reserved name!');
            return;
        }
        
        // Add new section
        this.customSections.push(sectionName);
        const sectionKey = sectionName.toLowerCase().replace(/\s+/g, '-');
        this.tasks[sectionKey] = [];
        
        // Save to localStorage
        this.saveCustomSections();
        this.saveTasks();
        
        // Re-render tasks to show new section
        this.renderTasks();
        
        this.closeTaskModal();
    }
    
    updateTaskCharCounter() {
        const count = this.taskInput.value.length;
        this.charCount.textContent = count;
        
        // Enable/disable create button
        const createBtn = document.getElementById('create-task');
        createBtn.disabled = count === 0;
    }
    
    updateSectionCharCounter() {
        const count = this.sectionInput.value.length;
        this.sectionCharCount.textContent = count;
        
        // Enable/disable create button
        const createBtn = document.getElementById('create-section');
        createBtn.disabled = count === 0;
    }
    
    selectCategory(category) {
        this.currentCategory = category;
        
        // Update button states
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.category === category);
        });
        
        // Show/hide date input
        if (category === 'others') {
            this.dateContainer.style.display = 'block';
        } else {
            this.dateContainer.style.display = 'none';
        }
    }
    

    
    handleDateChange() {
        const selectedDate = this.dateInput.value;
        if (!selectedDate) return;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const taskDate = new Date(selectedDate);
        taskDate.setHours(0, 0, 0, 0);
        
        // If selected date is today, auto-switch to Today category
        if (taskDate.getTime() === today.getTime()) {
            this.selectCategory('today');
            this.dateInput.value = ''; // Clear the date since it's going to Today
        }
    }
    
    createTask() {
        const taskText = this.taskInput.value.trim();
        if (!taskText) return;
        
        if (this.editingTaskId) {
            // Update existing task
            const task = this.tasks[this.editingTaskCategory].find(t => t.id === this.editingTaskId);
            if (task) {
                task.text = taskText;
                task.category = this.currentCategory;
                
                // Handle date properly for all categories
                if (this.currentCategory === 'others') {
                    // For Others category, use the date value (or remove if empty)
                    if (this.dateInput.value) {
                        task.date = this.dateInput.value;
                    } else {
                        delete task.date; // Remove date if cleared
                    }
                } else if (this.currentCategory === 'today') {
                    delete task.date; // Remove date when moving to Today
                } else {
                    // For custom sections, handle date the same as Others
                    if (this.dateInput.value) {
                        task.date = this.dateInput.value;
                    } else {
                        delete task.date; // Remove date if cleared
                    }
                }
                
                // If category changed, move the task
                if (this.editingTaskCategory !== this.currentCategory) {
                    // Remove from old category
                    this.tasks[this.editingTaskCategory] = this.tasks[this.editingTaskCategory].filter(t => t.id !== this.editingTaskId);
                    // Add to new category
                    this.tasks[this.currentCategory].push(task);
                }
            }
            
            // Reset editing state
            this.editingTaskId = null;
            this.editingTaskCategory = null;
        } else {
            // Create new task
            let finalCategory = this.currentCategory;
            let taskDate = this.dateInput.value;
            
            // Auto-categorization based on date
            if (taskDate) {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                const selectedDate = new Date(taskDate);
                selectedDate.setHours(0, 0, 0, 0);
                
                // If date is today, move to Today category and remove date
                if (selectedDate.getTime() === today.getTime()) {
                    finalCategory = 'today';
                    taskDate = null; // Remove date for Today tasks
                }
            }
            
            const task = {
                id: Date.now(),
                text: taskText,
                completed: false,
                category: finalCategory
            };
            
            if (finalCategory === 'others' && taskDate) {
                task.date = taskDate;
            }
            
            this.tasks[finalCategory].push(task);
        }
        
        this.saveTasks();
        this.renderTasks();
        this.closeTaskModal();
    }
    
    toggleTask(taskId, category) {
        const task = this.tasks[category].find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks(); // Save after toggling task
            this.renderTasks();
        }
    }
    
    handleTaskTap(taskId, category) {
        const now = Date.now();
        const timeDiff = now - this.lastTap;
        
        if (timeDiff < 300 && timeDiff > 0) {
            // Double tap detected
            this.toggleTask(taskId, category);
        }
        
        this.lastTap = now;
    }
    
    renderTasks() {
        console.log('Rendering tasks...', this.tasks);
        console.log('Custom sections:', this.customSections);
        
        // Get the tasks container
        const tasksContainer = document.querySelector('#tasks .tab-inner');
        
        if (!tasksContainer) {
            console.error('Tasks container not found!');
            return;
        }
        
        // Save important elements before clearing
        const dateElement = tasksContainer.querySelector('.date');
        const actionBar = document.getElementById('action-bar');
        
        // Clear everything except preserved elements
        tasksContainer.innerHTML = '';
        
        // Re-add preserved elements
        if (dateElement) tasksContainer.appendChild(dateElement);
        if (actionBar) tasksContainer.appendChild(actionBar);
        
        // Render default sections
        this.renderSectionHTML('today', 'Today');
        this.renderSectionHTML('others', 'Others');
        
        // Render custom sections
        this.customSections.forEach(sectionName => {
            const sectionKey = sectionName.toLowerCase().replace(/\s+/g, '-');
            this.renderSectionHTML(sectionKey, sectionName);
        });
        
        // Add inline section creation area at the bottom
        this.renderInlineSectionCreator();
    }
    
    renderSectionHTML(sectionKey, sectionTitle) {
        const tasksContainer = document.querySelector('#tasks .tab-inner');
        
        // Check if this is a custom section (not 'today' or 'others')
        const isCustomSection = sectionKey !== 'today' && sectionKey !== 'others';
        
        // Create section HTML
        const sectionDiv = document.createElement('div');
        sectionDiv.className = 'task-section';
        
        // All sections use the same header structure initially
        sectionDiv.innerHTML = `
            <div class="section-header">
                <h3 class="section-title" ${isCustomSection ? `data-section-key="${sectionKey}" data-custom="true"` : ''}>${sectionTitle}</h3>
                <button class="section-add-btn" onclick="addTodoTask('${sectionKey}')">+</button>
            </div>
            <div class="task-list" id="${sectionKey}-tasks">
                <div class="no-tasks">No tasks</div>
            </div>
        `;
        
        tasksContainer.appendChild(sectionDiv);
        
        // Add long-press handlers for custom sections
        if (isCustomSection) {
            const sectionTitle = sectionDiv.querySelector('.section-title');
            this.addSectionLongPressHandlers(sectionTitle, sectionKey);
        }
        
        // Render tasks for this section
        this.renderTaskSection(sectionKey);
    }
    
    showOthersDatePicker() {
        // Find "Others" section header
        const allHeaders = document.querySelectorAll('.section-header');
        let sectionHeader = null;
        
        for (let header of allHeaders) {
            const titleElement = header.querySelector('h3');
            if (titleElement && titleElement.textContent.trim() === 'Others') {
                sectionHeader = header;
                break;
            }
        }
        
        if (sectionHeader && !sectionHeader.querySelector('.others-date-picker')) {
            // Get tomorrow's date for min attribute
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const tomorrowString = tomorrow.toISOString().split('T')[0];
            
            // Create date picker element
            const datePicker = document.createElement('div');
            datePicker.className = 'others-date-picker';
            datePicker.innerHTML = `
                <div class="date-input-wrapper">
                    <input type="date" class="others-date-input" min="${tomorrowString}" title="Select date for task">
                    <span class="date-placeholder">add date</span>
                </div>
            `;
            
            // Insert between title and button
            const addButton = sectionHeader.querySelector('.section-add-btn');
            sectionHeader.insertBefore(datePicker, addButton);
            
            // Setup date picker functionality
            this.setupOthersDatePicker();
        }
    }
    
    hideOthersDatePicker() {
        const datePicker = document.querySelector('.others-date-picker');
        if (datePicker) {
            datePicker.remove();
        }
    }

    setupOthersDatePicker() {
        const dateInput = document.querySelector('.others-date-input');
        const datePlaceholder = document.querySelector('.date-placeholder');
        
        if (dateInput && datePlaceholder) {
            // Handle placeholder visibility
            const updatePlaceholder = () => {
                if (dateInput.value) {
                    dateInput.classList.add('has-value');
                    datePlaceholder.style.opacity = '0';
                } else {
                    dateInput.classList.remove('has-value');
                    datePlaceholder.style.opacity = '1';
                }
            };
            
            // Initial state - ensure placeholder is visible
            updatePlaceholder();
            
            dateInput.addEventListener('change', updatePlaceholder);
            dateInput.addEventListener('input', updatePlaceholder);
            dateInput.addEventListener('focus', () => {
                datePlaceholder.style.opacity = '0';
            });
            dateInput.addEventListener('blur', updatePlaceholder);
        }
    }

    renderInlineSectionCreator() {
        const tasksContainer = document.querySelector('#tasks .tab-inner');
        
        // Create the floating section creator container
        const sectionCreatorDiv = document.createElement('div');
        sectionCreatorDiv.className = 'floating-section-creator';
        sectionCreatorDiv.id = 'floating-section-creator';
        
        // Default state with separator line and floating + button
        sectionCreatorDiv.innerHTML = `
            <div class="section-separator"></div>
            <div class="floating-section-controls">
                <div class="inline-section-input-container" id="inline-section-input-container" style="display: none;">
                    <input type="text" class="inline-section-input" id="inline-section-input" placeholder="enter section name" maxlength="50">
                </div>
                <button class="floating-add-section-btn" id="floating-add-section-btn">+</button>
            </div>
        `;
        
        tasksContainer.appendChild(sectionCreatorDiv);
        
        // Add event listeners
        this.setupFloatingSectionCreator();
    }
    
    setupFloatingSectionCreator() {
        const floatingBtn = document.getElementById('floating-add-section-btn');
        const inputContainer = document.getElementById('inline-section-input-container');
        const input = document.getElementById('inline-section-input');
        
        floatingBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            if (floatingBtn.classList.contains('floating-cancel-section-btn')) {
                this.cancelFloatingSectionCreation();
            } else {
                this.startFloatingSectionCreation();
            }
        });
        
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.saveFloatingSection();
            } else if (e.key === 'Escape') {
                this.cancelFloatingSectionCreation();
            }
        });
        
        // Handle clicking outside to cancel
        const handleOutsideClick = (e) => {
            const creator = document.getElementById('floating-section-creator');
            if (creator && !creator.contains(e.target) && inputContainer.style.display === 'block') {
                this.cancelFloatingSectionCreation();
                document.removeEventListener('click', handleOutsideClick);
            }
        };
        
        // Add the outside click listener when input is shown
        input.addEventListener('focus', () => {
            setTimeout(() => document.addEventListener('click', handleOutsideClick), 100);
        });
    }
    
    startFloatingSectionCreation() {
        const floatingBtn = document.getElementById('floating-add-section-btn');
        const inputContainer = document.getElementById('inline-section-input-container');
        const input = document.getElementById('inline-section-input');
        
        // Lock navigation while creating section
        this.lockNavigation();
        
        // Keep the + but rotate it to × and show input
        floatingBtn.className = 'floating-cancel-section-btn';
        inputContainer.style.display = 'block';
        
        // Focus on input
        setTimeout(() => input.focus(), 50);
    }
    
    saveFloatingSection() {
        const input = document.getElementById('inline-section-input');
        const sectionName = input.value.trim();
        
        if (!sectionName) {
            this.cancelFloatingSectionCreation();
            return;
        }
        
        // Check if section already exists
        if (this.customSections.includes(sectionName) || 
            sectionName.toLowerCase() === 'today' || 
            sectionName.toLowerCase() === 'others') {
            alert('Section already exists or uses reserved name!');
            input.focus();
            return;
        }
        
        // Add new section
        this.customSections.push(sectionName);
        const sectionKey = sectionName.toLowerCase().replace(/\s+/g, '-');
        this.tasks[sectionKey] = [];
        
        // Save to localStorage
        this.saveCustomSections();
        this.saveTasks();
        
        // Unlock navigation before re-rendering
        this.unlockNavigation();
        
        // Re-render tasks to show new section
        this.renderTasks();
    }
    
    cancelFloatingSectionCreation() {
        const floatingBtn = document.getElementById('floating-add-section-btn');
        const inputContainer = document.getElementById('inline-section-input-container');
        const input = document.getElementById('inline-section-input');
        
        // Unlock navigation when canceling
        this.unlockNavigation();
        
        // Reset button state - keep the + text, just change class
        floatingBtn.className = 'floating-add-section-btn';
        inputContainer.style.display = 'none';
        input.value = '';
    }
    
    renderTasksWithAnimation(direction) {
        // Store selected task info
        const selectedTaskId = this.selectedTask ? this.selectedTask.id : null;
        
        // Render tasks normally
        this.renderTasks();
        
        // Re-select the moved task
        if (selectedTaskId && this.selectionMode) {
            const newSelectedElement = document.querySelector(`[data-task-id="${selectedTaskId}"]`);
            if (newSelectedElement) {
                newSelectedElement.classList.add('selected');
                
                // Add animation class
                newSelectedElement.classList.add(direction === 'up' ? 'move-up-animation' : 'move-down-animation');
                
                // Update selected task reference
                const taskCategory = newSelectedElement.dataset.category;
                this.selectedTask = { 
                    id: selectedTaskId, 
                    category: taskCategory, 
                    element: newSelectedElement 
                };
                
                // Recreate overlay action bar
                this.createOverlayActionBar(newSelectedElement);
                
                // Scroll the selected task into view
                setTimeout(() => {
                    newSelectedElement.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                        inline: 'nearest'
                    });
                }, 100);
                
                // Remove animation class after animation completes
                setTimeout(() => {
                    newSelectedElement.classList.remove('move-up-animation', 'move-down-animation');
                }, 300);
            }
        }
    }
    
    renderTaskSection(category) {
        const container = document.getElementById(`${category}-tasks`);
        const tasks = this.tasks[category];
        
        if (tasks.length === 0) {
            container.innerHTML = '<div class="no-tasks">No tasks</div>';
            return;
        }
        
        // Reverse the order so newest tasks appear first
        const reversedTasks = [...tasks].reverse();
        
        container.innerHTML = reversedTasks.map(task => {
            const dateDisplay = task.date ? `<span class="task-date">${this.formatDate(task.date)}</span>` : '';
            return `
                <div class="task-item ${task.completed ? 'completed' : ''}" 
                     data-task-id="${task.id}" data-category="${category}">
                    <div class="task-text">${task.text}</div>
                    <div class="task-meta">
                        ${dateDisplay}
                    </div>
                </div>
            `;
        }).join('');
        
        // Add event listeners to each task item
        container.querySelectorAll('.task-item').forEach(item => {
            const taskId = parseInt(item.dataset.taskId);
            const taskCategory = item.dataset.category;
            
            // Click handler for double-tap or selection switching
            item.addEventListener('click', () => {
                if (!this.selectionMode) {
                    this.handleTaskTap(taskId, taskCategory);
                } else {
                    // In selection mode, switch to this task
                    this.switchSelectedTask(taskId, taskCategory, item);
                }
            });
            
            // Long press handlers
            let pressTimer;
            let startY = 0;
            let hasMoved = false;
            
            item.addEventListener('mousedown', (e) => {
                if (!this.selectionMode) {
                    startY = e.clientY;
                    hasMoved = false;
                    pressTimer = setTimeout(() => {
                        if (!hasMoved) {
                            this.enterSelectionMode(taskId, taskCategory, item);
                        }
                    }, 800);
                }
            });
            
            item.addEventListener('mousemove', (e) => {
                if (Math.abs(e.clientY - startY) > 10) {
                    hasMoved = true;
                    clearTimeout(pressTimer);
                }
            });
            
            item.addEventListener('mouseup', () => {
                clearTimeout(pressTimer);
            });
            
            item.addEventListener('mouseleave', () => {
                clearTimeout(pressTimer);
            });
            
            // Touch events for mobile
            item.addEventListener('touchstart', (e) => {
                if (!this.selectionMode) {
                    startY = e.touches[0].clientY;
                    hasMoved = false;
                    pressTimer = setTimeout(() => {
                        if (!hasMoved) {
                            this.enterSelectionMode(taskId, taskCategory, item);
                        }
                    }, 800);
                }
            });
            
            item.addEventListener('touchmove', (e) => {
                if (e.touches.length > 0 && Math.abs(e.touches[0].clientY - startY) > 10) {
                    hasMoved = true;
                    clearTimeout(pressTimer);
                }
            });
            
            item.addEventListener('touchend', (e) => {
                clearTimeout(pressTimer);
            });
            
            item.addEventListener('touchcancel', (e) => {
                clearTimeout(pressTimer);
            });
        });
    }
    
    formatDate(dateString) {
        const taskDate = new Date(dateString);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        
        // Reset time parts for accurate comparison
        taskDate.setHours(0, 0, 0, 0);
        today.setHours(0, 0, 0, 0);
        tomorrow.setHours(0, 0, 0, 0);
        
        if (taskDate.getTime() === tomorrow.getTime()) {
            return 'Tomorrow';
        }
        
        return taskDate.toLocaleDateString('en-GB', { 
            day: 'numeric', 
            month: 'short' 
        });
    }
    
    // Selection mode methods
    enterSelectionMode(taskId, category, element) {
        this.selectionMode = true;
        this.selectedTask = { id: taskId, category: category, element: element };
        
        // Create overlay action bar for the new selected task
        this.createOverlayActionBar(element);
        
        // Mark task as selected
        element.classList.add('selected');
    }
    
    switchSelectedTask(taskId, category, element) {
        // If clicking the same task that's already selected, do nothing (keep selection)
        if (this.selectedTask && this.selectedTask.id === taskId) {
            return;
        }
        
        // Remove selection from current task
        if (this.selectedTask) {
            this.selectedTask.element.classList.remove('selected');
        }
        
        // Select the new task
        this.selectedTask = { id: taskId, category: category, element: element };
        element.classList.add('selected');
        
        // Create overlay action bar for the new selected task
        this.createOverlayActionBar(element);
    }
    
    exitSelectionMode() {
        this.selectionMode = false;
        
        // Remove overlay action bar from task
        this.removeOverlayActionBar();
        
        // Hide section action bar if visible
        const sectionActionBar = document.getElementById('section-action-bar');
        if (sectionActionBar && sectionActionBar.style.display === 'flex') {
            sectionActionBar.style.display = 'none';
        }
        
        // Remove selection from task
        if (this.selectedTask) {
            this.selectedTask.element.classList.remove('selected');
            this.selectedTask = null;
        }
        
        // Clear any editing state
        this.editingTaskId = null;
        this.editingTaskCategory = null;
        
        // Remove section selection
        if (this.selectedSection) {
            this.selectedSection.element.classList.remove('selected');
            this.selectedSection = null;
        }
    }
    
    createOverlayActionBar(taskElement) {
        // Remove any existing overlay action bar
        this.removeOverlayActionBar();
        
        // Create overlay action bar
        const overlayActionBar = document.createElement('div');
        overlayActionBar.className = 'task-overlay-action-bar';
        overlayActionBar.id = 'task-overlay-action-bar';
        
        // Create action buttons
        const moveUpBtn = document.createElement('button');
        moveUpBtn.className = 'action-btn move-up';
        moveUpBtn.innerHTML = '<span>^</span>';
        moveUpBtn.addEventListener('click', () => this.moveTaskUp());
        
        const moveDownBtn = document.createElement('button');
        moveDownBtn.className = 'action-btn move-down';
        moveDownBtn.innerHTML = '<span>^</span>';
        moveDownBtn.addEventListener('click', () => this.moveTaskDown());
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'action-btn delete';
        deleteBtn.innerHTML = '<span>×</span>';
        deleteBtn.addEventListener('click', () => this.deleteSelectedTaskAndSelectNext());
        
        const editBtn = document.createElement('button');
        editBtn.className = 'action-btn edit';
        editBtn.innerHTML = '<span>✎</span>';
        editBtn.addEventListener('click', () => this.editSelectedTask());
        
        const okBtn = document.createElement('button');
        okBtn.className = 'action-btn ok';
        okBtn.innerHTML = '<span>✓</span>';
        okBtn.addEventListener('click', () => this.exitSelectionMode());
        
        // Append buttons to action bar
        overlayActionBar.appendChild(moveUpBtn);
        overlayActionBar.appendChild(moveDownBtn);
        overlayActionBar.appendChild(deleteBtn);
        overlayActionBar.appendChild(editBtn);
        overlayActionBar.appendChild(okBtn);
        
        // Append action bar to task element
        taskElement.appendChild(overlayActionBar);
    }
    
    removeOverlayActionBar() {
        const existingOverlay = document.getElementById('task-overlay-action-bar');
        if (existingOverlay) {
            existingOverlay.remove();
        }
    }
    
    addSectionLongPressHandlers(sectionElement, sectionKey) {
        let pressTimer;
        let startY = 0;
        let hasMoved = false;
        
        // Mouse events
        sectionElement.addEventListener('mousedown', (e) => {
            startY = e.clientY;
            hasMoved = false;
            pressTimer = setTimeout(() => {
                if (!hasMoved) {
                    this.deleteSection(sectionKey, sectionElement.textContent);
                }
            }, 800);
        });
        
        sectionElement.addEventListener('mousemove', (e) => {
            if (Math.abs(e.clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        sectionElement.addEventListener('mouseup', () => {
            clearTimeout(pressTimer);
        });
        
        sectionElement.addEventListener('mouseleave', () => {
            clearTimeout(pressTimer);
        });
        
        // Touch events for mobile
        sectionElement.addEventListener('touchstart', (e) => {
            startY = e.touches[0].clientY;
            hasMoved = false;
            pressTimer = setTimeout(() => {
                if (!hasMoved) {
                    this.deleteSection(sectionKey, sectionElement.textContent);
                }
            }, 800);
        });
        
        sectionElement.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0 && Math.abs(e.touches[0].clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        sectionElement.addEventListener('touchend', (e) => {
            clearTimeout(pressTimer);
        });
        
        sectionElement.addEventListener('touchcancel', (e) => {
            clearTimeout(pressTimer);
        });
    }
    
    moveTaskUp() {
        if (!this.selectedTask) return;
        
        const { id, category } = this.selectedTask;
        const allSections = this.getAllSectionsInOrder();
        const currentSectionIndex = allSections.findIndex(section => section.key === category);
        
        if (currentSectionIndex === -1) return;
        
        const currentSectionTasks = this.tasks[category];
        const taskIndex = currentSectionTasks.findIndex(t => t.id === id);
        
        if (taskIndex < currentSectionTasks.length - 1) {
            // Move up within current section - swap with task above
            [currentSectionTasks[taskIndex], currentSectionTasks[taskIndex + 1]] = 
            [currentSectionTasks[taskIndex + 1], currentSectionTasks[taskIndex]];
            
            this.saveTasks();
            this.renderTasksWithAnimation('up');
        } else {
            // Task is at top of current section, move to previous section
            const prevSectionIndex = currentSectionIndex - 1;
            if (prevSectionIndex >= 0) {
                const prevSection = allSections[prevSectionIndex];
                const task = currentSectionTasks.find(t => t.id === id);
                
                if (task) {
                    // Remove from current section
                    this.tasks[category] = this.tasks[category].filter(t => t.id !== id);
                    
                    // Add to beginning of previous section (bottom in display)
                    this.tasks[prevSection.key].unshift(task);
                    
                    this.saveTasks();
                    this.renderTasksWithAnimation('up');
                }
            }
        }
    }
    
    moveTaskDown() {
        if (!this.selectedTask) return;
        
        const { id, category } = this.selectedTask;
        const allSections = this.getAllSectionsInOrder();
        const currentSectionIndex = allSections.findIndex(section => section.key === category);
        
        if (currentSectionIndex === -1) return;
        
        const currentSectionTasks = this.tasks[category];
        const taskIndex = currentSectionTasks.findIndex(t => t.id === id);
        
        if (taskIndex > 0) {
            // Move down within current section - swap with task below
            [currentSectionTasks[taskIndex], currentSectionTasks[taskIndex - 1]] = 
            [currentSectionTasks[taskIndex - 1], currentSectionTasks[taskIndex]];
            
            this.saveTasks();
            this.renderTasksWithAnimation('down');
        } else {
            // Task is at bottom of current section, move to next section
            const nextSectionIndex = currentSectionIndex + 1;
            if (nextSectionIndex < allSections.length) {
                const nextSection = allSections[nextSectionIndex];
                const task = currentSectionTasks.find(t => t.id === id);
                
                if (task) {
                    // Remove from current section
                    this.tasks[category] = this.tasks[category].filter(t => t.id !== id);
                    
                    // Add to end of next section (top in display)
                    this.tasks[nextSection.key].push(task);
                    
                    this.saveTasks();
                    this.renderTasksWithAnimation('down');
                }
            }
        }
    }
    
    getAllSectionsInOrder() {
        // Return sections in the order they appear: Today, Others, then custom sections
        const sections = [
            { key: 'today', label: 'Today' },
            { key: 'others', label: 'Others' }
        ];
        
        // Add custom sections in the order they were created
        this.customSections.forEach(sectionName => {
            const sectionKey = sectionName.toLowerCase().replace(/\s+/g, '-');
            sections.push({ key: sectionKey, label: sectionName });
        });
        
        return sections;
    }
    
    deleteSelectedTask() {
        if (!this.selectedTask) return;
        
        const { id, category } = this.selectedTask;
        const tasks = this.tasks[category];
        const index = tasks.findIndex(t => t.id === id);
        
        if (index !== -1) {
            tasks.splice(index, 1);
            this.saveTasks();
            this.renderTasks();
            
            // Smart selection: try to select the next logical task within the same section
            let nextTask = null;
            
            // First, try to select the task that took the deleted task's position
            if (tasks.length > 0 && index < tasks.length) {
                nextTask = tasks[index];
            }
            // If that doesn't exist (we deleted the last task), try the previous task
            else if (tasks.length > 0 && index > 0) {
                nextTask = tasks[index - 1];
            }
            // If no tasks left in current section, exit selection mode
            // (Don't jump to other sections - let user decide where to go next)
            
            if (nextTask) {
                // Find the DOM element for the next task and select it
                setTimeout(() => {
                    const nextElement = document.querySelector(`[data-task-id="${nextTask.id}"][data-category="${category}"]`);
                    if (nextElement) {
                        this.switchSelectedTask(nextTask.id, category, nextElement);
                    } else {
                        this.exitSelectionMode();
                    }
                }, 100); // Small delay to ensure DOM is updated
            } else {
                this.exitSelectionMode(); // No tasks left in section, exit selection mode
            }
        }
    }
    
    deleteSelectedTaskAndSelectNext() {
        if (!this.selectedTask) return;
        
        const { id, category } = this.selectedTask;
        const tasks = this.tasks[category];
        const index = tasks.findIndex(t => t.id === id);
        
        if (index !== -1) {
            tasks.splice(index, 1);
            this.saveTasks();
            this.renderTasks();
            
            // Always exit selection mode after deletion
            this.exitSelectionMode();
        }
    }
    
    editSelectedTask() {
        if (!this.selectedTask) return;
        
        const { id, category, element } = this.selectedTask;
        const task = this.tasks[category].find(t => t.id === id);
        
        if (task && element) {
            // Transform the task element into an inline editable input
            this.createInlineEditTask(element, task, category);
        }
    }
    
    createInlineEditTask(taskElement, task, category) {
        // Remove the overlay action bar
        this.removeOverlayActionBar();
        
        // Store original task data for potential cancellation
        const originalText = task.text;
        
        // Replace task content with inline input
        taskElement.className = 'task-item inline-task-editing';
        taskElement.innerHTML = `
            <input type="text" class="inline-edit-input" value="${task.text}" maxlength="100">
        `;
        
        // Get the input element
        const input = taskElement.querySelector('.inline-edit-input');
        
        // Focus and select all text
        setTimeout(() => {
            input.focus();
            input.select();
        }, 50);
        
        // Store references to event handlers for proper cleanup
        const handleKeydown = (e) => {
            if (e.key === 'Enter') {
                this.saveInlineEdit(task, input.value.trim(), taskElement, category);
                cleanup();
            } else if (e.key === 'Escape') {
                this.cancelInlineEdit(taskElement, originalText, category);
                cleanup();
            }
        };
        
        const handleOutsideClick = (e) => {
            if (!taskElement.contains(e.target)) {
                this.saveInlineEdit(task, input.value.trim(), taskElement, category);
                cleanup();
            }
        };
        
        const cleanup = () => {
            input.removeEventListener('keydown', handleKeydown);
            document.removeEventListener('click', handleOutsideClick);
        };
        
        // Add event listeners
        input.addEventListener('keydown', handleKeydown);
        setTimeout(() => document.addEventListener('click', handleOutsideClick), 100);
    }
    
    saveInlineEdit(task, newText, taskElement, category) {
        if (!newText) {
            // If empty, cancel the edit
            this.cancelInlineEdit(taskElement, task.text, category);
            return;
        }
        
        // Update the task text
        task.text = newText;
        
        // Clear editing state before saving and re-rendering
        this.selectedTask = null;
        this.selectionMode = false;
        
        // Save and re-render
        this.saveTasks();
        this.renderTasks();
        
        // Ensure clean exit from selection mode
        this.exitSelectionMode();
    }
    
    cancelInlineEdit(taskElement, originalText, category) {
        // Clear editing state before re-rendering
        this.selectedTask = null;
        this.selectionMode = false;
        
        // Restore original task content and re-render
        this.renderTasks();
        
        // Ensure clean exit from selection mode
        this.exitSelectionMode();
    }
}

/* --------------- APPLICATION INITIALIZATION --------------- */
// Initialize the tab navigator when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const navigator = new TabNavigator();
    // Make task manager accessible globally for onclick handlers and debugging
    window.navigator = navigator;
    window.taskManager = navigator.taskManager;
});

// Update the date display to current date
document.addEventListener('DOMContentLoaded', () => {
    const dateElements = document.querySelectorAll('.date');
    const today = new Date();
    const dateString = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`;
    
    dateElements.forEach(element => {
        element.textContent = dateString;
    });
    
    // Initialize home tab functionality
    initializeHomeTab();
});

/* --------------- HOME TAB FUNCTIONALITY --------------- */
// Home Tab Variables and Data Storage
let currentDayIndex = new Date().getDay(); // Current day (0=Sunday, 1=Monday, ..., 6=Saturday)
let currentHomeTaskType = '';
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const todayIndex = new Date().getDay();

// Task storage for home tab
let dailyTasks = [];
window.dailyTasks = dailyTasks; // Make it accessible globally

let weeklyTasks = {
    0: [], // Sunday
    1: [], // Monday
    2: [], // Tuesday
    3: [], // Wednesday
    4: [], // Thursday
    5: [], // Friday
    6: []  // Saturday
};

function initializeHomeTab() {
    updateCurrentDay();
    loadHomeTasks();
    renderHomeTasks();
    
    // Setup modal handlers
    setupHomeModalHandlers();
    setupDailyTaskModal();
    setupWeeklyTaskModal();
    setupWeeklySwipeNavigation();
    
    // Set up midnight cleanup for daily tasks
    setupDailyTaskMidnightReset();
    
    // Set up Monday reset for weekly tasks
    setupWeeklyTaskMondayReset();
    
    // Add some sample tasks if none exist
    if (dailyTasks.length === 0) {
        dailyTasks.push({
            id: Date.now(),
            text: 'Sample daily task',
            completed: false
        });
    }
    
    if (weeklyTasks[currentDayIndex].length === 0) {
        weeklyTasks[currentDayIndex].push({
            id: Date.now() + 1,
            text: 'Sample weekly task',
            completed: false
        });
    }
    
    renderHomeTasks();
}

function setupDailyTaskMidnightReset() {
    // Calculate time until next midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const timeUntilMidnight = tomorrow - now;
    
    // Set timeout for first reset at midnight
    setTimeout(() => {
        resetDailyTasks();
        
        // Then set up daily reset (every 24 hours)
        setInterval(() => {
            resetDailyTasks();
        }, 24 * 60 * 60 * 1000); // 24 hours in milliseconds
        
    }, timeUntilMidnight);
}

function resetDailyTasks() {
    let tasksReset = 0;
    
    // Reset all completed daily tasks to incomplete
    dailyTasks.forEach(task => {
        if (task.completed) {
            task.completed = false;
            tasksReset++;
        }
    });
    
    if (tasksReset > 0) {
        console.log(`Midnight reset: Reset ${tasksReset} daily tasks for the new day`);
        // Save the updated tasks
        localStorage.setItem('dailyTasks', JSON.stringify(dailyTasks));
        // Re-render to show the changes
        renderDailyHomeTasks();
    }
}

function setupWeeklyTaskMondayReset() {
    // Calculate time until next Monday at midnight
    const now = new Date();
    const nextMonday = new Date(now);
    
    // Find next Monday
    const daysUntilMonday = (1 - now.getDay() + 7) % 7; // 0 = Sunday, 1 = Monday
    if (daysUntilMonday === 0 && now.getHours() === 0 && now.getMinutes() === 0) {
        // If it's Monday at midnight, reset now and schedule for next week
        resetWeeklyTasks();
        nextMonday.setDate(nextMonday.getDate() + 7);
    } else if (daysUntilMonday === 0) {
        // If it's Monday but not midnight, schedule for next Monday
        nextMonday.setDate(nextMonday.getDate() + 7);
    } else {
        // Schedule for the coming Monday
        nextMonday.setDate(nextMonday.getDate() + daysUntilMonday);
    }
    
    nextMonday.setHours(0, 0, 0, 0);
    const timeUntilMonday = nextMonday - now;
    
    // Set timeout for first reset on Monday
    setTimeout(() => {
        resetWeeklyTasks();
        
        // Then set up weekly reset (every 7 days)
        setInterval(() => {
            resetWeeklyTasks();
        }, 7 * 24 * 60 * 60 * 1000); // 7 days in milliseconds
        
    }, timeUntilMonday);
}

function resetWeeklyTasks() {
    let tasksReset = 0;
    
    // Reset all completed weekly tasks to incomplete for all days
    Object.keys(weeklyTasks).forEach(dayIndex => {
        if (weeklyTasks[dayIndex] && Array.isArray(weeklyTasks[dayIndex])) {
            weeklyTasks[dayIndex].forEach(task => {
                if (task.completed) {
                    task.completed = false;
                    tasksReset++;
                }
            });
        }
    });
    
    if (tasksReset > 0) {
        console.log(`Monday reset: Reset ${tasksReset} weekly tasks for the new week`);
        // Save the updated tasks
        localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
        // Re-render to show the changes if we're on the weekly view
        if (window.renderWeeklyHomeTasks) {
            renderWeeklyHomeTasks();
        }
    }
}

function setupHomeModalHandlers() {
    const modal = document.getElementById('home-task-modal');
    const taskInput = document.getElementById('home-task-input');
    const charCount = document.getElementById('home-char-count');
    const cancelBtn = document.getElementById('cancel-home-task');
    const createBtn = document.getElementById('create-home-task');
    
    // Character counter
    taskInput.addEventListener('input', () => {
        charCount.textContent = taskInput.value.length;
    });
    
    // Cancel button
    cancelBtn.addEventListener('click', closeHomeTaskModal);
    
    // Create button
    createBtn.addEventListener('click', saveHomeTask);
    
    // Close on outside click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeHomeTaskModal();
        }
    });
}

function updateCurrentDay() {
    const dayElement = document.getElementById('current-day');
    if (!dayElement) return;
    
    const dayName = days[currentDayIndex].charAt(0).toUpperCase() + days[currentDayIndex].slice(1).toLowerCase();
    const isToday = currentDayIndex === todayIndex;
    
    dayElement.innerHTML = dayName + (isToday ? '<span class="today-indicator">●</span>' : '');
}

function previousDay() {
    currentDayIndex = (currentDayIndex - 1 + 7) % 7;
    updateCurrentDay();
    renderWeeklyHomeTasks();
}

function nextDay() {
    currentDayIndex = (currentDayIndex + 1) % 7;
    updateCurrentDay();
    renderWeeklyHomeTasks();
}

/* --- Daily Task Creation Functions --- */
function addHomeTask(type) {
    // Don't allow new task creation during selection mode
    if (homeSelectionMode) return;
    
    // Use the same working approach as To-do buttons
    if (type === 'daily') {
        // Use TaskManager's createInlineTask method which works perfectly for To-do
        if (window.taskManager) {
            window.taskManager.createInlineTask('daily');
        }
    } else if (type === 'weekly') {
        // Use TaskManager's createInlineTask method for weekly tasks
        if (window.taskManager) {
            window.taskManager.createInlineTask('weekly');
        }
    }
}

function addTodoTask(sectionKey) {
    // Don't allow new task creation during selection mode
    if (window.taskManager && window.taskManager.selectionMode) return;
    
    // Create inline task for the specific section
    if (window.taskManager) {
        window.taskManager.createInlineTask(sectionKey);
    }
}

function openDailyTaskModal() {
    const modal = document.getElementById('daily-task-modal');
    const taskInput = document.getElementById('daily-task-input');
    
    modal.style.display = 'flex';
    setTimeout(() => taskInput.focus(), 100);
}

function closeDailyTaskModal() {
    const modal = document.getElementById('daily-task-modal');
    const taskInput = document.getElementById('daily-task-input');
    const charCount = document.getElementById('daily-char-count');
    
    modal.style.display = 'none';
    taskInput.value = '';
    charCount.textContent = '0';
}

function createDailyTask() {
    const taskInput = document.getElementById('daily-task-input');
    const taskText = taskInput.value.trim();
    
    if (!taskText) return;
    
    // Create new task
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    // Add to daily tasks
    dailyTasks.push(newTask);
    localStorage.setItem('dailyTasks', JSON.stringify(dailyTasks));
    
    // Close modal and re-render
    closeDailyTaskModal();
    renderDailyHomeTasks();
}

function setupDailyTaskModal() {
    const modal = document.getElementById('daily-task-modal');
    const taskInput = document.getElementById('daily-task-input');
    const charCount = document.getElementById('daily-char-count');
    const cancelBtn = document.getElementById('daily-cancel-btn');
    const createBtn = document.getElementById('daily-create-btn');
    
    // Character counter
    taskInput.addEventListener('input', () => {
        charCount.textContent = taskInput.value.length;
    });
    
    // Enter key to create
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            createDailyTask();
        } else if (e.key === 'Escape') {
            closeDailyTaskModal();
        }
    });
    
    // Button events
    cancelBtn.addEventListener('click', closeDailyTaskModal);
    createBtn.addEventListener('click', createDailyTask);
    
    // Click outside to close
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeDailyTaskModal();
        }
    });
}

/* --- Weekly Task Creation Functions --- */
function openWeeklyTaskModal() {
    const modal = document.getElementById('weekly-task-modal');
    const taskInput = document.getElementById('weekly-task-input');
    
    modal.style.display = 'flex';
    setTimeout(() => taskInput.focus(), 100);
}

function closeWeeklyTaskModal() {
    const modal = document.getElementById('weekly-task-modal');
    const taskInput = document.getElementById('weekly-task-input');
    const charCount = document.getElementById('weekly-char-count');
    
    modal.style.display = 'none';
    taskInput.value = '';
    charCount.textContent = '0';
}

function createWeeklyTask() {
    const taskInput = document.getElementById('weekly-task-input');
    const taskText = taskInput.value.trim();
    
    if (!taskText) return;
    
    // Create new task
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    // Add to current day's weekly tasks
    if (!weeklyTasks[currentDayIndex]) {
        weeklyTasks[currentDayIndex] = [];
    }
    weeklyTasks[currentDayIndex].push(newTask);
    localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
    
    // Close modal and re-render
    closeWeeklyTaskModal();
    renderWeeklyHomeTasks();
}

function setupWeeklyTaskModal() {
    const modal = document.getElementById('weekly-task-modal');
    const taskInput = document.getElementById('weekly-task-input');
    const charCount = document.getElementById('weekly-char-count');
    const cancelBtn = document.getElementById('weekly-cancel-btn');
    const createBtn = document.getElementById('weekly-create-btn');
    
    // Character counter
    taskInput.addEventListener('input', () => {
        charCount.textContent = taskInput.value.length;
    });
    
    // Enter key to create
    taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            createWeeklyTask();
        } else if (e.key === 'Escape') {
            closeWeeklyTaskModal();
        }
    });
    
    // Button events
    cancelBtn.addEventListener('click', closeWeeklyTaskModal);
    createBtn.addEventListener('click', createWeeklyTask);
    
    // Click outside to close
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeWeeklyTaskModal();
        }
    });
}



function closeHomeTaskModal() {
    const modal = document.getElementById('home-task-modal');
    const taskInput = document.getElementById('home-task-input');
    const charCount = document.getElementById('home-char-count');
    
    modal.style.display = 'none';
    taskInput.value = '';
    charCount.textContent = '0';
    currentHomeTaskType = '';
}

function saveHomeTask() {
    const taskInput = document.getElementById('home-task-input');
    const taskText = taskInput.value.trim();
    const createBtn = document.getElementById('create-home-task');
    
    if (!taskText) {
        alert('Please enter a task!');
        return;
    }
    
    // Check if we're editing an existing task
    if (window.editingHomeDailyTask) {
        const taskId = window.editingHomeDailyTask.id;
        const task = dailyTasks.find(t => t.id === taskId);
        
        if (task) {
            task.text = taskText;
            saveHomeTasks();
            renderHomeTasks();
        }
        
        // Reset editing state
        window.editingHomeDailyTask = null;
        createBtn.textContent = 'Add Task';
        
        closeHomeTaskModal();
        return;
    }
    
    // Check if we're editing an existing weekly task
    if (window.editingHomeWeeklyTask) {
        const taskId = window.editingHomeWeeklyTask.id;
        const currentDayTasks = weeklyTasks[currentDayIndex] || [];
        const task = currentDayTasks.find(t => t.id === taskId);
        
        if (task) {
            task.text = taskText;
            localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
            renderHomeTasks();
        }
        
        // Reset editing state
        window.editingHomeWeeklyTask = null;
        createBtn.textContent = 'Add Task';
        
        closeHomeTaskModal();
        return;
    }
    
    // Create new task
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false
    };
    
    if (currentHomeTaskType === 'daily') {
        dailyTasks.push(newTask);
    } else if (currentHomeTaskType === 'weekly') {
        if (!weeklyTasks[currentDayIndex]) {
            weeklyTasks[currentDayIndex] = [];
        }
        weeklyTasks[currentDayIndex].push(newTask);
    }
    
    saveHomeTasks();
    renderHomeTasks();
    closeHomeTaskModal();
}

function toggleHomeTask(type, taskId) {
    let tasks;
    if (type === 'daily') {
        tasks = dailyTasks;
    } else {
        tasks = weeklyTasks[currentDayIndex];
    }
    
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveHomeTasks();
        renderHomeTasks();
    }
}

/* --- Home Task Rendering Functions --- */
function renderHomeTasks() {
    renderDailyHomeTasks();
    renderWeeklyHomeTasks();
}

function renderDailyHomeTasks() {
    const container = document.getElementById('daily-tasks');
    if (!container) return;
    
    container.innerHTML = '';
    
    dailyTasks.forEach(task => {
        const taskElement = createHomeTaskElement(task, 'daily');
        container.appendChild(taskElement);
    });
}

function renderWeeklyHomeTasks() {
    const container = document.getElementById('weekly-tasks');
    if (!container) return;
    
    container.innerHTML = '';
    
    const currentDayTasks = weeklyTasks[currentDayIndex] || [];
    currentDayTasks.forEach(task => {
        const taskElement = createHomeTaskElement(task, 'weekly');
        container.appendChild(taskElement);
    });
}

function createHomeTaskElement(task, type) {
    const div = document.createElement('div');
    div.className = `home-task-item ${task.completed ? 'completed' : ''}`;
    div.dataset.taskId = task.id;
    div.dataset.taskType = type;
    
    const formattedText = task.text.replace(/\n/g, '<br>');
    
    div.innerHTML = `<span class="home-task-text">${formattedText}</span>`;
    
    // Add click functionality for selection mode or double-tap
    div.addEventListener('click', function(e) {
        if (homeSelectionMode && (type === 'daily' || type === 'weekly')) {
            // In selection mode, switch to this task or exit if same task
            if (selectedHomeTask && selectedHomeTask.id === task.id) {
                if (type === 'daily') {
                    exitHomeSelectionMode();
                } else {
                    exitWeeklySelectionMode();
                }
            } else {
                if (type === 'daily') {
                    switchSelectedHomeTask(task.id, type, div);
                } else {
                    switchSelectedWeeklyTask(task.id, type, div);
                }
            }
        } else {
            // Double-tap to toggle completion
            handleHomeTaskTap(task.id, type);
        }
    });
    
    // Long press handlers for daily tasks only
    if (type === 'daily') {
        let pressTimer;
        let startY = 0;
        let hasMoved = false;
        
        div.addEventListener('mousedown', (e) => {
            if (!homeSelectionMode) {
                startY = e.clientY;
                hasMoved = false;
                pressTimer = setTimeout(() => {
                    if (!hasMoved) {
                        enterHomeSelectionMode(task.id, type, div);
                    }
                }, 800);
            }
        });
        
        div.addEventListener('mousemove', (e) => {
            if (Math.abs(e.clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        div.addEventListener('mouseup', () => {
            clearTimeout(pressTimer);
        });
        
        div.addEventListener('mouseleave', () => {
            clearTimeout(pressTimer);
        });
        
        // Touch events for mobile
        div.addEventListener('touchstart', (e) => {
            if (!homeSelectionMode) {
                startY = e.touches[0].clientY;
                hasMoved = false;
                pressTimer = setTimeout(() => {
                    if (!hasMoved) {
                        enterHomeSelectionMode(task.id, type, div);
                    }
                }, 800);
            }
        });
        
        div.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0 && Math.abs(e.touches[0].clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        div.addEventListener('touchend', (e) => {
            clearTimeout(pressTimer);
        });
        
        div.addEventListener('touchcancel', (e) => {
            clearTimeout(pressTimer);
        });
    } else {
        // For weekly tasks, add long press functionality
        let pressTimer;
        let startY = 0;
        let hasMoved = false;
        
        div.addEventListener('mousedown', (e) => {
            if (!homeSelectionMode) {
                startY = e.clientY;
                hasMoved = false;
                pressTimer = setTimeout(() => {
                    if (!hasMoved) {
                        enterWeeklySelectionMode(task.id, type, div);
                    }
                }, 800);
            }
        });
        
        div.addEventListener('mousemove', (e) => {
            if (Math.abs(e.clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        div.addEventListener('mouseup', () => {
            clearTimeout(pressTimer);
        });
        
        div.addEventListener('mouseleave', () => {
            clearTimeout(pressTimer);
        });
        
        // Touch events for mobile
        div.addEventListener('touchstart', (e) => {
            if (!homeSelectionMode) {
                startY = e.touches[0].clientY;
                hasMoved = false;
                pressTimer = setTimeout(() => {
                    if (!hasMoved) {
                        enterWeeklySelectionMode(task.id, type, div);
                    }
                }, 800);
            }
        });
        
        div.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0 && Math.abs(e.touches[0].clientY - startY) > 10) {
                hasMoved = true;
                clearTimeout(pressTimer);
            }
        });
        
        div.addEventListener('touchend', (e) => {
            clearTimeout(pressTimer);
        });
        
        div.addEventListener('touchcancel', (e) => {
            clearTimeout(pressTimer);
        });
        
        // Use same simple double-tap logic as daily tasks
        div.addEventListener('click', function(e) {
            if (!homeSelectionMode) {
                // Use the exact same working logic as daily tasks
                handleHomeTaskTap(task.id, type);
            } else {
                // In selection mode, single click switches selected task
                if (weeklySelectionMode) {
                    switchSelectedWeeklyTask(task.id, type, div);
                } else {
                    switchSelectedHomeTask(task.id, type, div);
                }
            }
        });
    }
    
    return div;
}

function saveHomeTasks() {
    localStorage.setItem('dailyTasks', JSON.stringify(dailyTasks));
    localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
}

function loadHomeTasks() {
    const savedDailyTasks = localStorage.getItem('dailyTasks');
    const savedWeeklyTasks = localStorage.getItem('weeklyTasks');
    
    if (savedDailyTasks) {
        dailyTasks = JSON.parse(savedDailyTasks);
        window.dailyTasks = dailyTasks; // Keep window reference in sync
    }
    
    if (savedWeeklyTasks) {
        weeklyTasks = JSON.parse(savedWeeklyTasks);
    }
}

/* --- Home Task Selection Mode --- */
// Home tab selection mode variables
let homeSelectionMode = false;
let selectedHomeTask = null;

// Home tab selection mode functions
function enterHomeSelectionMode(taskId, type, element) {
    homeSelectionMode = true;
    selectedHomeTask = { id: taskId, type: type, element: element };
    
    // Show daily action bar
    document.getElementById('daily-action-bar').style.display = 'flex';
    
    // Disable the + button during selection mode
    const addBtn = document.getElementById('daily-add-btn');
    if (addBtn) {
        addBtn.disabled = true;
        addBtn.style.opacity = '0.5';
        addBtn.style.cursor = 'not-allowed';
    }
    
    // Mark task as selected
    element.classList.add('selected');
    
    // Setup action bar event listeners
    setupDailyActionBarEvents();
}

function switchSelectedHomeTask(taskId, type, element) {
    // If clicking the same task that's already selected, exit selection mode
    if (selectedHomeTask && selectedHomeTask.id === taskId) {
        exitHomeSelectionMode();
        return;
    }
    
    // Remove selection from current task
    if (selectedHomeTask) {
        selectedHomeTask.element.classList.remove('selected');
    }
    
    // Select the new task
    selectedHomeTask = { id: taskId, type: type, element: element };
    element.classList.add('selected');
}

function exitHomeSelectionMode() {
    homeSelectionMode = false;
    
    // Hide daily action bar
    document.getElementById('daily-action-bar').style.display = 'none';
    
    // Re-enable the + button when exiting selection mode
    const addBtn = document.getElementById('daily-add-btn');
    if (addBtn) {
        addBtn.disabled = false;
        addBtn.style.opacity = '1';
        addBtn.style.cursor = 'pointer';
    }
    
    // Remove selection from task
    if (selectedHomeTask) {
        selectedHomeTask.element.classList.remove('selected');
        selectedHomeTask = null;
    }
}

function setupDailyActionBarEvents() {
    // Remove existing event listeners and add new ones
    const moveUpBtn = document.getElementById('daily-move-up');
    const moveDownBtn = document.getElementById('daily-move-down');
    const deleteBtn = document.getElementById('daily-delete-task');
    const editBtn = document.getElementById('daily-edit-task');
    
    // Clone buttons to remove existing event listeners
    const newMoveUpBtn = moveUpBtn.cloneNode(true);
    const newMoveDownBtn = moveDownBtn.cloneNode(true);
    const newDeleteBtn = deleteBtn.cloneNode(true);
    const newEditBtn = editBtn.cloneNode(true);
    
    moveUpBtn.parentNode.replaceChild(newMoveUpBtn, moveUpBtn);
    moveDownBtn.parentNode.replaceChild(newMoveDownBtn, moveDownBtn);
    deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
    editBtn.parentNode.replaceChild(newEditBtn, editBtn);
    
    // Add new event listeners
    newMoveUpBtn.addEventListener('click', moveHomeDailyTaskUp);
    newMoveDownBtn.addEventListener('click', moveHomeDailyTaskDown);
    newDeleteBtn.addEventListener('click', deleteHomeDailyTask);
    newEditBtn.addEventListener('click', editHomeDailyTask);
}

function handleHomeTaskTap(taskId, type) {
    const now = Date.now();
    const key = `${type}_${taskId}`;
    
    if (!window.homeTaskTaps) {
        window.homeTaskTaps = {};
    }
    
    const lastTap = window.homeTaskTaps[key] || 0;
    const timeDiff = now - lastTap;
    
    if (timeDiff < 500 && timeDiff > 50) {
        // Double tap detected
        toggleHomeTask(type, taskId);
        // Clear the tap to prevent triple taps
        delete window.homeTaskTaps[key];
    } else {
        // Store this tap
        window.homeTaskTaps[key] = now;
    }
}

function moveHomeDailyTaskUp() {
    if (!selectedHomeTask || selectedHomeTask.type !== 'daily') return;
    
    const taskId = selectedHomeTask.id;
    const taskIndex = dailyTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex > 0) {
        // Swap with task above
        [dailyTasks[taskIndex], dailyTasks[taskIndex - 1]] = 
        [dailyTasks[taskIndex - 1], dailyTasks[taskIndex]];
        
        saveHomeTasks();
        renderHomeTasks();
        
        // Re-select the moved task
        setTimeout(() => {
            const newElement = document.querySelector(`[data-task-id="${taskId}"]`);
            if (newElement) {
                selectedHomeTask = { id: taskId, type: 'daily', element: newElement };
                newElement.classList.add('selected');
                // Keep action bar visible
                document.getElementById('daily-action-bar').style.display = 'flex';
            }
        }, 50);
    }
}

function moveHomeDailyTaskDown() {
    if (!selectedHomeTask || selectedHomeTask.type !== 'daily') return;
    
    const taskId = selectedHomeTask.id;
    const taskIndex = dailyTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex < dailyTasks.length - 1) {
        // Swap with task below
        [dailyTasks[taskIndex], dailyTasks[taskIndex + 1]] = 
        [dailyTasks[taskIndex + 1], dailyTasks[taskIndex]];
        
        saveHomeTasks();
        renderHomeTasks();
        
        // Re-select the moved task
        setTimeout(() => {
            const newElement = document.querySelector(`[data-task-id="${taskId}"]`);
            if (newElement) {
                selectedHomeTask = { id: taskId, type: 'daily', element: newElement };
                newElement.classList.add('selected');
                // Keep action bar visible
                document.getElementById('daily-action-bar').style.display = 'flex';
            }
        }, 50);
    }
}

function deleteHomeDailyTask() {
    if (!selectedHomeTask || selectedHomeTask.type !== 'daily') return;
    
    const taskId = selectedHomeTask.id;
    const taskIndex = dailyTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex !== -1) {
        // Remove the task
        dailyTasks.splice(taskIndex, 1);
        saveHomeTasks();
        renderHomeTasks();
        
        // Smart selection logic
        if (dailyTasks.length === 0) {
            // No tasks left, exit selection mode
            exitHomeSelectionMode();
        } else {
            // Select the next logical task
            let nextTaskIndex;
            
            if (taskIndex < dailyTasks.length) {
                // Select the next task (same index position)
                nextTaskIndex = taskIndex;
            } else {
                // We deleted the last task, select the new last task
                nextTaskIndex = dailyTasks.length - 1;
            }
            
            // Re-render and then select the next task
            setTimeout(() => {
                const nextTaskId = dailyTasks[nextTaskIndex].id;
                const nextElement = document.querySelector(`[data-task-id="${nextTaskId}"]`);
                
                if (nextElement) {
                    // Update selection to next task
                    selectedHomeTask = { 
                        id: nextTaskId, 
                        type: 'daily', 
                        element: nextElement 
                    };
                    nextElement.classList.add('selected');
                    
                    // Keep action bar visible
                    document.getElementById('daily-action-bar').style.display = 'flex';
                }
            }, 50);
        }
    }
}

function editHomeDailyTask() {
    if (!selectedHomeTask || selectedHomeTask.type !== 'daily') return;
    
    const taskId = selectedHomeTask.id;
    const task = dailyTasks.find(t => t.id === taskId);
    
    if (task) {
        // Set editing mode for home task
        window.editingHomeDailyTask = { id: taskId, originalText: task.text };
        
        // Open home task modal with existing text
        const modal = document.getElementById('home-task-modal');
        const taskInput = document.getElementById('home-task-input');
        const charCount = document.getElementById('home-char-count');
        const createBtn = document.getElementById('create-home-task');
        
        taskInput.value = task.text;
        charCount.textContent = task.text.length;
        createBtn.textContent = 'Update Task';
        
        // Set task type for editing
        currentHomeTaskType = 'daily';
        
        modal.style.display = 'flex';
        setTimeout(() => taskInput.focus(), 100);
        
        exitHomeSelectionMode();
    }
}

/* --------------- WEEKLY SELECTION MODE FUNCTIONS --------------- */
let weeklySelectionMode = false;
let selectedWeeklyTask = null;

function enterWeeklySelectionMode(taskId, type, element) {
    homeSelectionMode = true; // Use same global flag to prevent conflicts
    weeklySelectionMode = true;
    selectedWeeklyTask = { id: taskId, type: type, element: element };
    
    // Show weekly action bar
    document.getElementById('weekly-action-bar').style.display = 'flex';
    
    // Hide the + button during selection mode
    const addBtn = document.querySelector('.add-task-btn[onclick="addHomeTask(\'weekly\')"]');
    if (addBtn) {
        addBtn.style.display = 'none';
    }
    
    // Mark task as selected
    element.classList.add('selected');
    
    // Setup weekly action bar event listeners
    setupWeeklyActionBarEvents();
}

function switchSelectedWeeklyTask(taskId, type, element) {
    // If clicking the same task that's already selected, exit selection mode
    if (selectedWeeklyTask && selectedWeeklyTask.id === taskId) {
        exitWeeklySelectionMode();
        return;
    }
    
    // Remove selection from current task
    if (selectedWeeklyTask) {
        selectedWeeklyTask.element.classList.remove('selected');
    }
    
    // Select the new task
    selectedWeeklyTask = { id: taskId, type: type, element: element };
    element.classList.add('selected');
}

function exitWeeklySelectionMode() {
    homeSelectionMode = false;
    weeklySelectionMode = false;
    
    // Hide weekly action bar
    document.getElementById('weekly-action-bar').style.display = 'none';
    
    // Show the + button when exiting selection mode
    const addBtn = document.querySelector('.add-task-btn[onclick="addHomeTask(\'weekly\')"]');
    if (addBtn) {
        addBtn.style.display = 'block';
    }
    
    // Remove selection from task
    if (selectedWeeklyTask) {
        selectedWeeklyTask.element.classList.remove('selected');
        selectedWeeklyTask = null;
    }
}

function setupWeeklyActionBarEvents() {
    // Remove existing event listeners and add new ones
    const moveUpBtn = document.getElementById('weekly-move-up');
    const moveDownBtn = document.getElementById('weekly-move-down');
    const deleteBtn = document.getElementById('weekly-delete-task');
    const editBtn = document.getElementById('weekly-edit-task');
    
    // Clone buttons to remove existing event listeners
    const newMoveUpBtn = moveUpBtn.cloneNode(true);
    const newMoveDownBtn = moveDownBtn.cloneNode(true);
    const newDeleteBtn = deleteBtn.cloneNode(true);
    const newEditBtn = editBtn.cloneNode(true);
    
    moveUpBtn.parentNode.replaceChild(newMoveUpBtn, moveUpBtn);
    moveDownBtn.parentNode.replaceChild(newMoveDownBtn, moveDownBtn);
    deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
    editBtn.parentNode.replaceChild(newEditBtn, editBtn);
    
    // Add new event listeners
    newMoveUpBtn.addEventListener('click', moveWeeklyTaskUp);
    newMoveDownBtn.addEventListener('click', moveWeeklyTaskDown);
    newDeleteBtn.addEventListener('click', deleteWeeklyTask);
    newEditBtn.addEventListener('click', editWeeklyTask);
}

function moveWeeklyTaskUp() {
    if (!selectedWeeklyTask || selectedWeeklyTask.type !== 'weekly') return;
    
    const taskId = selectedWeeklyTask.id;
    const currentDayTasks = weeklyTasks[currentDayIndex] || [];
    const taskIndex = currentDayTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex > 0) {
        // Swap with task above
        [currentDayTasks[taskIndex], currentDayTasks[taskIndex - 1]] = 
        [currentDayTasks[taskIndex - 1], currentDayTasks[taskIndex]];
        
        localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
        renderHomeTasks();
        
        // Re-select the moved task
        setTimeout(() => {
            const newElement = document.querySelector(`[data-task-id="${taskId}"]`);
            if (newElement) {
                selectedWeeklyTask = { id: taskId, type: 'weekly', element: newElement };
                newElement.classList.add('selected');
                // Keep action bar visible
                document.getElementById('weekly-action-bar').style.display = 'flex';
            }
        }, 50);
    }
}

function moveWeeklyTaskDown() {
    if (!selectedWeeklyTask || selectedWeeklyTask.type !== 'weekly') return;
    
    const taskId = selectedWeeklyTask.id;
    const currentDayTasks = weeklyTasks[currentDayIndex] || [];
    const taskIndex = currentDayTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex < currentDayTasks.length - 1) {
        // Swap with task below
        [currentDayTasks[taskIndex], currentDayTasks[taskIndex + 1]] = 
        [currentDayTasks[taskIndex + 1], currentDayTasks[taskIndex]];
        
        localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
        renderHomeTasks();
        
        // Re-select the moved task
        setTimeout(() => {
            const newElement = document.querySelector(`[data-task-id="${taskId}"]`);
            if (newElement) {
                selectedWeeklyTask = { id: taskId, type: 'weekly', element: newElement };
                newElement.classList.add('selected');
                // Keep action bar visible
                document.getElementById('weekly-action-bar').style.display = 'flex';
            }
        }, 50);
    }
}

function deleteWeeklyTask() {
    if (!selectedWeeklyTask || selectedWeeklyTask.type !== 'weekly') return;
    
    const taskId = selectedWeeklyTask.id;
    const currentDayTasks = weeklyTasks[currentDayIndex] || [];
    const taskIndex = currentDayTasks.findIndex(t => t.id === taskId);
    
    if (taskIndex !== -1) {
        // Remove the task
        currentDayTasks.splice(taskIndex, 1);
        localStorage.setItem('weeklyTasks', JSON.stringify(weeklyTasks));
        renderHomeTasks();
        
        // Smart selection logic
        if (currentDayTasks.length === 0) {
            // No tasks left, exit selection mode
            exitWeeklySelectionMode();
        } else {
            // Select the next logical task
            let nextTaskIndex;
            
            if (taskIndex < currentDayTasks.length) {
                nextTaskIndex = taskIndex; // Select the task that moved up
            } else {
                nextTaskIndex = currentDayTasks.length - 1; // Select the last task
            }
            
            setTimeout(() => {
                const nextTaskId = currentDayTasks[nextTaskIndex].id;
                const nextElement = document.querySelector(`[data-task-id="${nextTaskId}"]`);
                
                if (nextElement) {
                    // Update selection to next task
                    selectedWeeklyTask = { 
                        id: nextTaskId, 
                        type: 'weekly', 
                        element: nextElement 
                    };
                    nextElement.classList.add('selected');
                    
                    // Keep action bar visible
                    document.getElementById('weekly-action-bar').style.display = 'flex';
                }
            }, 50);
        }
    }
}

function editWeeklyTask() {
    if (!selectedWeeklyTask || selectedWeeklyTask.type !== 'weekly') return;
    
    const taskId = selectedWeeklyTask.id;
    const currentDayTasks = weeklyTasks[currentDayIndex] || [];
    const task = currentDayTasks.find(t => t.id === taskId);
    
    if (task) {
        // Set editing mode for weekly task
        window.editingHomeWeeklyTask = { id: taskId, originalText: task.text };
        
        // Open home task modal with existing text
        const modal = document.getElementById('home-task-modal');
        const taskInput = document.getElementById('home-task-input');
        const charCount = document.getElementById('home-char-count');
        const createBtn = document.getElementById('create-home-task');
        
        taskInput.value = task.text;
        charCount.textContent = task.text.length;
        createBtn.textContent = 'Update Task';
        
        // Set task type for editing
        currentHomeTaskType = 'weekly';
        
        modal.style.display = 'flex';
        setTimeout(() => taskInput.focus(), 100);
        
        exitWeeklySelectionMode();
    }
}

// Function to open the task creation modal (tasks only, no sections, no categories)
function openTaskCreationModal() {
    // Get the task manager instance from the global navigator
    const taskManager = window.taskManager;
    if (taskManager) {
        // Update minimum date before showing modal
        taskManager.updateDateInputMin();
        
        // Skip type selection and go directly to task creation form
        taskManager.creationTypeSelection.style.display = 'none';
        taskManager.taskCreationForm.style.display = 'block';
        taskManager.sectionCreationForm.style.display = 'none';
        
        // Set creation type to task
        taskManager.creationType = 'task';
        
        // Reset task form
        taskManager.taskInput.value = '';
        taskManager.charCount.textContent = '0';
        taskManager.dateInput.value = '';
        
        // Hide category selection entirely for daily tasks
        const categorySelection = document.getElementById('category-selection');
        if (categorySelection) {
            categorySelection.style.display = 'none';
        }
        
        // Hide date container since we don't need date selection for daily tasks
        const dateContainer = document.getElementById('date-container');
        if (dateContainer) {
            dateContainer.style.display = 'none';
        }
        
        // Set default category to today (internal use)
        taskManager.selectedCategory = 'today';
        
        // Show modal
        taskManager.modal.classList.add('show');
        
        // Focus on task input
        setTimeout(() => {
            taskManager.taskInput.focus();
        }, 100);
    }
}