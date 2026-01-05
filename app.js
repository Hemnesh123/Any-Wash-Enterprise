// Car Wash Booking Application
class CarWashBooking {
    constructor() {
        this.currentDate = new Date();
        this.selectedDate = null;
        this.selectedTime = null;
        this.bookings = this.loadBookings();
        this.timeSlots = this.generateTimeSlots();
        this.servicePrices = {
            basic: 15,
            premium: 25,
            deluxe: 40,
            full: 80
        };
        this.currentUser = null;
        this.users = this.loadUsers();
        this.managedTimeSlots = this.loadManagedTimeSlots();
        this.galleryImages = this.loadGalleryImages();
        this.websiteSettings = this.loadWebsiteSettings();
        this.calendarSettings = this.loadCalendarSettings();
        this.services = this.loadServices();
        
        this.init();
        this.updateServiceOptions();
    }

    init() {
        // Clear all localStorage data for fresh start
        if (window.location.search.includes('clear=true')) {
            localStorage.clear();
            console.log('All localStorage data cleared');
            window.history.replaceState({}, document.title, window.location.pathname);
        }
        
        this.checkAuthStatus();
        this.renderCalendar();
        // Check for password reset in URL
        this.checkPasswordReset();
        
        this.attachEventListeners();
        this.displayBookings();
        this.setupReminders();
        this.renderPublicGallery();
        this.updateWebsiteContent();
    }

    // Check for password reset in URL
    checkPasswordReset() {
        const urlParams = new URLSearchParams(window.location.search);
        const resetToken = urlParams.get('reset');
        const email = urlParams.get('email');
        
        if (resetToken && email) {
            // Show password reset modal
            document.getElementById('passwordResetModal').classList.remove('hidden');
            document.getElementById('resetToken').value = resetToken;
            document.getElementById('resetEmail').value = email;
        }
    }

    // Password reset functionality
    generatePasswordResetToken() {
        const token = Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
        return token;
    }

    requestPasswordReset(email) {
        const user = this.users.find(u => u.email === email);
        if (!user) {
            return { success: false, message: 'No account found with this email address.' };
        }
        
        const resetToken = this.generatePasswordResetToken();
        const resetData = {
            token: resetToken,
            email: email,
            timestamp: Date.now(),
            used: false
        };
        
        // Store reset token (in real app, this would be sent via email)
        const resetTokens = JSON.parse(localStorage.getItem('passwordResetTokens') || '[]');
        resetTokens.push(resetData);
        localStorage.setItem('passwordResetTokens', JSON.stringify(resetTokens));
        
        // Simulate sending email (in production, this would send actual email)
        console.log(`Password reset link: ${window.location.origin}?reset=${resetToken}&email=${email}`);
        alert(`Password reset instructions have been sent to ${email}. Check your email inbox.`);
        
        return { success: true, message: 'Password reset instructions sent to your email.' };
    }

    resetPassword(token, email, newPassword) {
        const resetTokens = JSON.parse(localStorage.getItem('passwordResetTokens') || '[]');
        const resetData = resetTokens.find(rt => rt.token === token && rt.email === email && !rt.used);
        
        if (!resetData) {
            return { success: false, message: 'Invalid or expired reset token.' };
        }
        
        // Check if token is expired (24 hours)
        if (Date.now() - resetData.timestamp > 24 * 60 * 60 * 1000) {
            return { success: false, message: 'Reset token has expired.' };
        }
        
        // Update user password
        const user = this.users.find(u => u.email === email);
        if (user) {
            user.password = newPassword;
            this.saveUsers();
            
            // Mark token as used
            resetData.used = true;
            localStorage.setItem('passwordResetTokens', JSON.stringify(resetTokens));
            
            return { success: true, message: 'Password reset successfully!' };
        }
        
        return { success: false, message: 'Failed to reset password.' };
    }

    // Authentication methods
    loadUsers() {
        const saved = localStorage.getItem('carWashUsers');
        if (saved) {
            return JSON.parse(saved);
        }
        // Create default admin user
        const defaultUsers = [
            {
                id: 'admin-1',
                name: 'Admin User',
                email: 'admin@sparklewash.com',
                phone: '555-0100',
                address: '123 Admin St, Admin City',
                password: 'admin123',
                role: 'admin',
                createdAt: new Date().toISOString()
            }
        ];
        localStorage.setItem('carWashUsers', JSON.stringify(defaultUsers));
        return defaultUsers;
    }

    saveUsers() {
        localStorage.setItem('carWashUsers', JSON.stringify(this.users));
    }

    checkAuthStatus() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.updateUIForAuthUser();
        }
    }

    updateUIForAuthUser() {
        if (this.currentUser) {
            // Show authenticated user UI
            document.getElementById('loginBtn').classList.add('hidden');
            document.getElementById('signupBtn').classList.add('hidden');
            document.getElementById('logoutBtn').classList.remove('hidden');
            document.getElementById('userInfo').classList.remove('hidden');
            document.getElementById('userInfo').textContent = `Welcome, ${this.currentUser.name}`;
            
            // Show admin section if user is admin
            if (this.currentUser.role === 'admin') {
                document.getElementById('adminLink').classList.remove('hidden');
                document.getElementById('admin').classList.remove('hidden');
            } else {
                // Hide admin section for non-admin users
                document.getElementById('adminLink').classList.add('hidden');
                document.getElementById('admin').classList.add('hidden');
            }
        } else {
            // Show non-authenticated UI
            document.getElementById('loginBtn').classList.remove('hidden');
            document.getElementById('signupBtn').classList.remove('hidden');
            document.getElementById('logoutBtn').classList.add('hidden');
            document.getElementById('userInfo').classList.add('hidden');
            document.getElementById('adminLink').classList.add('hidden');
            document.getElementById('admin').classList.add('hidden');
        }
    }

    login(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            this.updateUIForAuthUser();
            return { success: true, user };
        }
        return { success: false, message: 'Invalid email or password' };
    }

    signup(userData) {
        // Check if user already exists
        const existingUser = this.users.find(u => u.email === userData.email);
        if (existingUser) {
            return { success: false, message: 'User with this email already exists' };
        }

        // Validate passwords match
        if (userData.password !== userData.confirmPassword) {
            return { success: false, message: 'Passwords do not match' };
        }

        // Create new user
        const newUser = {
            id: 'user-' + Date.now(),
            name: userData.name,
            email: userData.email,
            phone: userData.phone,
            address: userData.address,
            password: userData.password,
            role: 'user',
            createdAt: new Date().toISOString()
        };

        this.users.push(newUser);
        this.saveUsers();

        // Auto-login after signup
        this.currentUser = newUser;
        localStorage.setItem('currentUser', JSON.stringify(newUser));
        this.updateUIForAuthUser();

        return { success: true, user: newUser };
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        this.updateUIForAuthUser();
        this.displayBookings();
    }

    // Services management
    loadServices() {
        const saved = localStorage.getItem('services');
        if (saved) {
            return JSON.parse(saved);
        }
        
        // Default services with MYR pricing
        const defaultServices = [
            {
                id: 'basic',
                name: 'Basic Wash',
                price: 25,
                currency: 'MYR',
                description: 'Exterior wash with basic cleaning. Includes wash, rinse, and dry.',
                duration: 30, // minutes
                features: ['Exterior wash', 'Basic cleaning', 'Rinse & dry'],
                isActive: true,
                isDefault: true
            },
            {
                id: 'premium',
                name: 'Premium Wash',
                price: 45,
                currency: 'MYR',
                description: 'Complete exterior cleaning with tire shine and interior vacuum.',
                duration: 45,
                features: ['Exterior wash', 'Interior vacuum', 'Tire shine', 'Windows clean'],
                isActive: true,
                isDefault: true
            },
            {
                id: 'deluxe',
                name: 'Deluxe Wash & Wax',
                price: 75,
                currency: 'MYR',
                description: 'Premium wash with hand wax application and full interior detail.',
                duration: 60,
                features: ['Premium wash', 'Hand wax', 'Interior detail', 'Dashboard polish'],
                isActive: true,
                isDefault: true
            },
            {
                id: 'full',
                name: 'Full Detail',
                price: 150,
                currency: 'MYR',
                description: 'Complete car detailing inside and out with paint protection.',
                duration: 120,
                features: ['Full exterior detail', 'Full interior detail', 'Paint protection', 'Engine bay clean'],
                isActive: true,
                isDefault: true
            }
        ];
        
        localStorage.setItem('services', JSON.stringify(defaultServices));
        return defaultServices;
    }

    saveServices() {
        localStorage.setItem('services', JSON.stringify(this.services));
        this.updateServiceOptions();
    }

    updateServiceOptions() {
        // Update service dropdown in booking form
        const serviceSelect = document.getElementById('serviceType');
        if (serviceSelect) {
            serviceSelect.innerHTML = '';
            
            this.services.filter(service => service.isActive).forEach(service => {
                const option = document.createElement('option');
                option.value = service.id;
                option.textContent = `${service.name} - MYR ${service.price}`;
                serviceSelect.appendChild(option);
            });
        }
    }

    // Calendar settings management
    loadCalendarSettings() {
        const saved = localStorage.getItem('calendarSettings');
        if (saved) {
            return JSON.parse(saved);
        }
        
        // Default calendar settings
        const defaultSettings = {
            enabled: false,
            apiKey: '',
            clientId: '',
            calendarId: 'primary',
            autoCreateEvents: true,
            eventDuration: 60, // minutes
            reminderMinutes: [15, 60], // minutes before event
            adminEmails: [] // List of admin emails to share calendar with
        };
        
        localStorage.setItem('calendarSettings', JSON.stringify(defaultSettings));
        return defaultSettings;
    }

    saveCalendarSettings() {
        localStorage.setItem('calendarSettings', JSON.stringify(this.calendarSettings));
    }

    // Website settings management
    loadWebsiteSettings() {
        const saved = localStorage.getItem('websiteSettings');
        if (saved) {
            return JSON.parse(saved);
        }
        
        // Default settings
        const defaultSettings = {
            siteName: 'Sparkle Wash',
            siteTitle: 'Sparkle Wash - Car Wash Booking',
            headerText: 'Premium Car Wash Services',
            footerText: '© 2024 Sparkle Wash. All rights reserved.',
            contactEmail: 'support@sparklewash.com',
            contactPhone: '555-0123',
            address: '123 Main St, City, State 12345'
        };
        
        localStorage.setItem('websiteSettings', JSON.stringify(defaultSettings));
        return defaultSettings;
    }

    saveWebsiteSettings() {
        localStorage.setItem('websiteSettings', JSON.stringify(this.websiteSettings));
        this.updateWebsiteContent();
    }

    updateWebsiteContent() {
        // Update page title
        document.title = this.websiteSettings.siteTitle;
        
        // Update header elements
        const siteNameElement = document.querySelector('h1');
        if (siteNameElement) siteNameElement.textContent = this.websiteSettings.siteName;
        
        const headerTextElement = document.querySelector('section h2');
        if (headerTextElement) headerTextElement.textContent = this.websiteSettings.headerText;
        
        // Update footer (if exists)
        const footerElements = document.querySelectorAll('footer');
        footerElements.forEach(footer => {
            footer.textContent = this.websiteSettings.footerText;
        });
    }

    // Gallery management
    loadGalleryImages() {
        const saved = localStorage.getItem('galleryImages');
        if (saved) {
            return JSON.parse(saved);
        }
        
        // Default gallery images
        const defaultImages = [
            {
                id: 'img-1',
                url: 'https://images.unsplash.com/photo-1552519507-da3351427b58?w=400&h=300&fit=crop',
                title: 'Exterior cleaning',
                category: 'basic',
                isDefault: true
            },
            {
                id: 'img-2',
                url: 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=400&h=300&fit=crop',
                title: 'Wheel cleaning',
                category: 'basic',
                isDefault: true
            },
            {
                id: 'img-3',
                url: 'https://images.unsplash.com/photo-1610216775396-293b1f0b8c31?w=400&h=300&fit=crop',
                title: 'Deep exterior clean',
                category: 'premium',
                isDefault: true
            },
            {
                id: 'img-4',
                url: 'https://images.unsplash.com/photo-1492144534655-ae79c828ce98?w=400&h=300&fit=crop',
                title: 'Interior vacuum',
                category: 'premium',
                isDefault: true
            },
            {
                id: 'img-5',
                url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=400&h=300&fit=crop',
                title: 'Professional wax finish',
                category: 'deluxe',
                isDefault: true
            },
            {
                id: 'img-6',
                url: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=400&h=300&fit=crop',
                title: 'Mirror-like shine',
                category: 'deluxe',
                isDefault: true
            },
            {
                id: 'img-7',
                url: 'https://images.unsplash.com/photo-1550959688-e9517bc5e123?w=400&h=300&fit=crop',
                title: 'Complete exterior detail',
                category: 'full',
                isDefault: true
            },
            {
                id: 'img-8',
                url: 'https://images.unsplash.com/photo-1542362567-b07e54358753?w=400&h=300&fit=crop',
                title: 'Deep interior cleaning',
                category: 'full',
                isDefault: true
            },
            {
                id: 'img-9',
                url: 'https://images.unsplash.com/photo-1549398305-8824041e39c4?w=400&h=300&fit=crop',
                title: 'Before: Dirty exterior',
                category: 'before-after',
                isDefault: true
            },
            {
                id: 'img-10',
                url: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=400&h=300&fit=crop',
                title: 'After: Pristine condition',
                category: 'before-after',
                isDefault: true
            },
            {
                id: 'img-11',
                url: 'https://images.unsplash.com/photo-1617654112369-ac40f0c211a6?w=400&h=300&fit=crop',
                title: 'Engine bay cleaning',
                category: 'special',
                isDefault: true
            },
            {
                id: 'img-12',
                url: 'https://images.unsplash.com/photo-1601368542762-c1909baedc11?w=400&h=300&fit=crop',
                title: 'Headlight restoration',
                category: 'special',
                isDefault: true
            }
        ];
        
        localStorage.setItem('galleryImages', JSON.stringify(defaultImages));
        return defaultImages;
    }

    saveGalleryImages() {
        localStorage.setItem('galleryImages', JSON.stringify(this.galleryImages));
    }

    // Time slot management
    loadManagedTimeSlots() {
        const saved = localStorage.getItem('managedTimeSlots');
        return saved ? JSON.parse(saved) : {};
    }

    saveManagedTimeSlots() {
        localStorage.setItem('managedTimeSlots', JSON.stringify(this.managedTimeSlots));
    }

    // Time slot generation
    generateTimeSlots() {
        const slots = [];
        for (let hour = 8; hour <= 17; hour++) {
            for (let minutes = 0; minutes < 60; minutes += 30) {
                const time = `${hour.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                slots.push({
                    time: time,
                    available: true
                });
            }
        }
        return slots;
    }

    // Calendar rendering
    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        // Update month display
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
        document.getElementById('currentMonth').textContent = `${monthNames[month]} ${year}`;
        
        // Get first day of month and number of days
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        // Clear calendar
        const calendarDays = document.getElementById('calendarDays');
        calendarDays.innerHTML = '';
        
        // Add empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            const emptyDay = document.createElement('div');
            calendarDays.appendChild(emptyDay);
        }
        
        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('div');
            const date = new Date(year, month, day);
            const dateStr = this.formatDate(date);
            const isPast = date < new Date().setHours(0,0,0,0);
            const hasBookings = this.bookings.some(booking => booking.date === dateStr);
            
            dayElement.className = `calendar-day border rounded-lg p-2 cursor-pointer transition ${
                isPast ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'hover:bg-blue-50 border-gray-300'
            } ${hasBookings ? 'bg-blue-100' : ''}`;
            
            dayElement.innerHTML = `
                <div class="text-center">
                    <div class="font-semibold">${day}</div>
                    ${hasBookings ? '<div class="text-xs text-blue-600 mt-1">Booked</div>' : ''}
                </div>
            `;
            
            if (!isPast) {
                dayElement.addEventListener('click', () => this.selectDate(date));
            }
            
            calendarDays.appendChild(dayElement);
        }
    }

    // Date selection
    selectDate(date) {
        this.selectedDate = date;
        const dateStr = this.formatDate(date);
        
        // Update UI to show selected date
        document.querySelectorAll('.calendar-day').forEach(day => {
            day.classList.remove('bg-blue-500', 'text-white');
        });
        
        event.target.closest('.calendar-day').classList.add('bg-blue-500', 'text-white');
        
        // Show time slots
        this.showTimeSlots(dateStr);
    }

    // Show available time slots
    showTimeSlots(dateStr) {
        const timeSlotsSection = document.getElementById('timeSlotsSection');
        const timeSlotsContainer = document.getElementById('timeSlots');
        
        timeSlotsSection.classList.remove('hidden');
        timeSlotsContainer.innerHTML = '';
        
        this.timeSlots.forEach(slot => {
            const isBooked = this.bookings.some(booking => 
                booking.date === dateStr && booking.time === slot.time
            );
            
            // Check if slot is manually marked as unavailable by admin
            const isUnavailable = this.managedTimeSlots[dateStr] && 
                                this.managedTimeSlots[dateStr][slot.time] && 
                                this.managedTimeSlots[dateStr][slot.time].status === 'unavailable';
            
            const slotElement = document.createElement('div');
            let statusClass, statusText, statusIcon;
            
            if (isBooked) {
                statusClass = 'booked cursor-not-allowed';
                statusText = 'Booked';
                statusIcon = 'fa-times';
            } else if (isUnavailable) {
                statusClass = 'bg-gray-500 cursor-not-allowed';
                statusText = 'Unavailable';
                statusIcon = 'fa-ban';
            } else {
                statusClass = 'available hover:shadow-lg';
                statusText = 'Available';
                statusIcon = 'fa-check';
            }
            
            slotElement.className = `time-slot p-3 rounded-lg text-center cursor-pointer text-white font-semibold ${statusClass}`;
            
            slotElement.innerHTML = `
                <i class="fas ${statusIcon} mb-1"></i>
                <div>${slot.time}</div>
                <div class="text-xs mt-1">${statusText}</div>
            `;
            
            if (!isBooked && !isUnavailable) {
                slotElement.addEventListener('click', () => this.selectTime(slot.time));
            }
            
            timeSlotsContainer.appendChild(slotElement);
        });
    }

    // Time selection
    selectTime(time) {
        this.selectedTime = time;
        
        // Update UI
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.classList.remove('selected');
        });
        event.target.closest('.time-slot').classList.add('selected');
        
        // Show booking form
        this.showBookingForm();
    }

    // Show booking form
    showBookingForm() {
        // Check if user is authenticated
        if (!this.currentUser) {
            alert('Please login or signup to make a booking');
            return;
        }
        
        const bookingForm = document.getElementById('bookingForm');
        const selectedDateTime = document.getElementById('selectedDateTime');
        
        bookingForm.classList.remove('hidden');
        selectedDateTime.textContent = `${this.formatDate(this.selectedDate)} at ${this.selectedTime}`;
        
        // Auto-populate customer fields
        document.getElementById('customerName').value = this.currentUser.name;
        document.getElementById('customerEmail').value = this.currentUser.email;
        document.getElementById('customerPhone').value = this.currentUser.phone;
        document.getElementById('customerAddress').value = this.currentUser.address;
        
        // Update price and description when service type changes
        document.getElementById('serviceType').addEventListener('change', (e) => {
            const service = this.services.find(s => s.id === e.target.value);
            const price = service ? service.price : 0;
            document.getElementById('selectedPrice').textContent = `MYR ${price}`;
            
            // Show/hide service description
            const descriptionDiv = document.getElementById('serviceDescription');
            const descriptionContent = document.getElementById('serviceDescriptionContent');
            
            if (service) {
                descriptionDiv.classList.remove('hidden');
                descriptionContent.innerHTML = `
                    <div class="space-y-2">
                        <p class="text-gray-700">${service.description}</p>
                        <div class="flex items-center justify-between">
                            <span class="text-sm text-gray-600">Duration:</span>
                            <span class="font-medium">${service.duration} minutes</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <span class="text-sm text-gray-600">Price:</span>
                            <span class="font-medium text-blue-600">MYR ${service.price}</span>
                        </div>
                        <div class="mt-3">
                            <p class="text-sm font-medium text-gray-700 mb-2">Features:</p>
                            <div class="flex flex-wrap gap-2">
                                ${service.features.map(feature => `
                                    <span class="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                        ${feature}
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                `;
            } else {
                descriptionDiv.classList.add('hidden');
                descriptionContent.innerHTML = '';
            }
        });
    }

    // Handle booking submission
    handleBookingSubmit(e) {
        e.preventDefault();
        
        // Check if user is authenticated
        if (!this.currentUser) {
            alert('Please login or signup to make a booking');
            return;
        }
        
        const customerName = document.getElementById('customerName').value;
        const customerEmail = document.getElementById('customerEmail').value;
        const customerPhone = document.getElementById('customerPhone').value;
        const customerAddress = document.getElementById('customerAddress').value;
        const carModel = document.getElementById('carModel').value;
        const serviceType = document.getElementById('serviceType').value;
        
        if (!this.selectedDate || !this.selectedTime) {
            alert('Please select a date and time for your booking.');
            return;
        }
        
        // Get service details
        const service = this.services.find(s => s.id === serviceType);
        const price = service ? service.price : 0;
        
        const booking = {
            id: 'booking-' + Date.now(),
            customerName,
            customerEmail,
            customerPhone,
            customerAddress,
            carModel,
            serviceType,
            price,
            date: this.selectedDate,
            time: this.selectedTime,
            userId: this.currentUser ? this.currentUser.id : null,
            createdAt: new Date().toISOString()
        };
        
        this.bookings.push(booking);
        this.saveBookings();
        
        // Refresh displays
        this.renderCalendar();
        this.displayBookings();
        
        // Schedule reminder
        this.scheduleReminder(booking);
        
        // Send email notifications
        this.sendBookingConfirmationEmail(booking);
        this.sendAdminNotificationEmail(booking);
        
        // Create Google Calendar event
        this.createCalendarEvent(booking);
        
        // Reset form and show success
        document.getElementById('bookingDetailsForm').reset();
        this.selectedDate = null;
        this.selectedTime = null;
        this.showSuccessModal();
    }

    // Display user bookings
    displayBookings() {
        const bookingsList = document.getElementById('bookingsList');
        
        if (!this.currentUser) {
            bookingsList.innerHTML = '<p class="text-gray-500">Please login to see your bookings.</p>';
            return;
        }
        
        const userBookings = this.bookings.filter(booking => booking.userId === this.currentUser.id);
        
        if (userBookings.length === 0) {
            bookingsList.innerHTML = '<p class="text-gray-500">No bookings found. Book your first car wash above!</p>';
            return;
        }
        
        bookingsList.innerHTML = userBookings.map(booking => `
            <div class="border rounded-lg p-4 hover:shadow-md transition">
                <div class="flex justify-between items-start">
                    <div>
                        <h4 class="font-semibold text-lg">${booking.customerName}</h4>
                        <p class="text-gray-600">${booking.date} at ${booking.time}</p>
                        <p class="text-gray-600">${booking.carModel} - ${booking.serviceType}</p>
                        <p class="text-gray-600">${booking.customerAddress}</p>
                        <p class="text-blue-600 font-semibold">MYR ${booking.price}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-sm text-gray-500">Booking ID: ${booking.id}</span>
                        <p class="text-xs text-green-600 mt-1">Confirmed</p>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // Cancel booking
    cancelBooking(bookingId) {
        if (confirm('Are you sure you want to cancel this booking?')) {
            this.bookings = this.bookings.filter(booking => booking.id !== bookingId);
            this.saveBookings();
            this.renderCalendar();
            this.displayBookings();
        }
    }

    // Admin time slot management
    showTimeSlotManagement() {
        const managementSection = document.getElementById('timeSlotManagement');
        
        // Hide all other management sections first
        document.getElementById('galleryManagement').classList.add('hidden');
        document.getElementById('serviceManagement').classList.add('hidden');
        document.getElementById('websiteSettingsManagement').classList.add('hidden');
        document.getElementById('calendarSettingsManagement').classList.add('hidden');
        document.getElementById('adminUserManagement').classList.add('hidden');
        
        managementSection.classList.toggle('hidden');
        
        if (!managementSection.classList.contains('hidden')) {
            // Set today's date as default
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('slotManagementDate').value = today;
            this.loadDayTimeSlots(today);
        }
    }

    loadDayTimeSlots(dateStr) {
        if (!dateStr) return;
        
        const adminSlotsGrid = document.getElementById('adminSlotsGrid');
        adminSlotsGrid.innerHTML = '';
        
        // Get all slots for this date (default + custom)
        const daySlots = this.getAllSlotsForDate(dateStr);
        
        daySlots.forEach(slot => {
            const isBooked = this.bookings.some(booking => 
                booking.date === dateStr && booking.time === slot.time
            );
            
            const isUnavailable = this.managedTimeSlots[dateStr] && 
                                this.managedTimeSlots[dateStr][slot.time] && 
                                this.managedTimeSlots[dateStr][slot.time].status === 'unavailable';
            
            const slotElement = document.createElement('div');
            let statusClass, statusText, statusIcon;
            
            if (isBooked) {
                statusClass = 'bg-red-500 cursor-not-allowed';
                statusText = 'Booked';
                statusIcon = 'fa-user';
            } else if (isUnavailable) {
                statusClass = 'bg-gray-500 cursor-pointer hover:bg-gray-600';
                statusText = 'Unavailable';
                statusIcon = 'fa-ban';
            } else {
                statusClass = 'bg-green-500 cursor-pointer hover:bg-green-600';
                statusText = 'Available';
                statusIcon = 'fa-check';
            }
            
            slotElement.className = `p-3 rounded-lg text-center text-white font-semibold transition ${statusClass}`;
            
            slotElement.innerHTML = `
                <i class="fas ${statusIcon} mb-1"></i>
                <div class="text-sm">${slot.time}</div>
                <div class="text-xs mt-1">${statusText}</div>
                ${slot.custom ? '<div class="text-xs bg-purple-600 rounded px-1 mt-1">Custom</div>' : ''}
            `;
            
            // Add click handler for non-booked slots
            if (!isBooked) {
                slotElement.addEventListener('click', () => this.toggleSlotStatus(dateStr, slot.time));
            }
            
            adminSlotsGrid.appendChild(slotElement);
        });
    }

    getAllSlotsForDate(dateStr) {
        const defaultSlots = this.timeSlots.map(slot => ({ ...slot, custom: false }));
        const customSlots = this.getCustomSlotsForDate(dateStr);
        
        // Combine and sort by time
        const allSlots = [...defaultSlots, ...customSlots];
        return allSlots.sort((a, b) => a.time.localeCompare(b.time));
    }

    getCustomSlotsForDate(dateStr) {
        if (!this.managedTimeSlots[dateStr]) return [];
        
        return Object.entries(this.managedTimeSlots[dateStr])
            .filter(([time, data]) => data.custom)
            .map(([time, data]) => ({ time, custom: true }));
    }

    toggleSlotStatus(dateStr, time) {
        if (!this.managedTimeSlots[dateStr]) {
            this.managedTimeSlots[dateStr] = {};
        }
        
        if (!this.managedTimeSlots[dateStr][time]) {
            this.managedTimeSlots[dateStr][time] = { status: 'available' };
        }
        
        const currentStatus = this.managedTimeSlots[dateStr][time].status;
        
        // Toggle between available and unavailable
        if (currentStatus === 'available') {
            this.managedTimeSlots[dateStr][time].status = 'unavailable';
        } else {
            this.managedTimeSlots[dateStr][time].status = 'available';
        }
        
        this.saveManagedTimeSlots();
        this.loadDayTimeSlots(dateStr);
    }

    markAllSlots(dateStr, status) {
        if (!this.managedTimeSlots[dateStr]) {
            this.managedTimeSlots[dateStr] = {};
        }
        
        const allSlots = this.getAllSlotsForDate(dateStr);
        
        allSlots.forEach(slot => {
            const isBooked = this.bookings.some(booking => 
                booking.date === dateStr && booking.time === slot.time
            );
            
            // Don't change status of booked slots
            if (!isBooked) {
                if (!this.managedTimeSlots[dateStr][slot.time]) {
                    this.managedTimeSlots[dateStr][slot.time] = {};
                }
                this.managedTimeSlots[dateStr][slot.time].status = status;
            }
        });
        
        this.saveManagedTimeSlots();
        this.loadDayTimeSlots(dateStr);
    }

    addCustomTimeSlot(dateStr, startTime, endTime) {
        if (!this.managedTimeSlots[dateStr]) {
            this.managedTimeSlots[dateStr] = {};
        }
        
        // Generate 30-minute slots between start and end time
        const start = new Date(`2000-01-01T${startTime}`);
        const end = new Date(`2000-01-01T${endTime}`);
        
        while (start < end) {
            const timeStr = start.toTimeString().slice(0, 5);
            
            // Check if slot already exists
            if (!this.managedTimeSlots[dateStr][timeStr]) {
                this.managedTimeSlots[dateStr][timeStr] = {
                    status: 'available',
                    custom: true
                };
            }
            
            start.setMinutes(start.getMinutes() + 30);
        }
        
        this.saveManagedTimeSlots();
        this.loadDayTimeSlots(dateStr);
        
        // Hide custom form
        document.getElementById('customSlotForm').classList.add('hidden');
        document.getElementById('customStartTime').value = '';
        document.getElementById('customEndTime').value = '';
    }

    // Admin settings management
    showWebsiteSettingsManagement() {
        const settingsSection = document.getElementById('websiteSettingsManagement');
        settingsSection.classList.toggle('hidden');
        
        if (!settingsSection.classList.contains('hidden')) {
            this.loadWebsiteSettingsForm();
        }
    }

    loadWebsiteSettingsForm() {
        // Populate form with current settings
        document.getElementById('siteName').value = this.websiteSettings.siteName;
        document.getElementById('siteTitle').value = this.websiteSettings.siteTitle;
        document.getElementById('headerText').value = this.websiteSettings.headerText;
        document.getElementById('footerText').value = this.websiteSettings.footerText;
        document.getElementById('contactEmail').value = this.websiteSettings.contactEmail;
        document.getElementById('contactPhone').value = this.websiteSettings.contactPhone;
        document.getElementById('address').value = this.websiteSettings.address;
    }

    saveWebsiteSettingsForm() {
        this.websiteSettings = {
            siteName: document.getElementById('siteName').value,
            siteTitle: document.getElementById('siteTitle').value,
            headerText: document.getElementById('headerText').value,
            footerText: document.getElementById('footerText').value,
            contactEmail: document.getElementById('contactEmail').value,
            contactPhone: document.getElementById('contactPhone').value,
            address: document.getElementById('address').value
        };
        
        this.saveWebsiteSettings();
        alert('Website settings saved successfully!');
    }

    // Admin user management
    showAdminUserManagement() {
        const userManagementSection = document.getElementById('adminUserManagement');
        userManagementSection.classList.toggle('hidden');
        
        if (!userManagementSection.classList.contains('hidden')) {
            this.loadUserManagement();
        }
    }

    loadUserManagement() {
        const userManagementList = document.getElementById('userManagementList');
        userManagementList.innerHTML = '';
        
        this.users.forEach(user => {
            const userElement = document.createElement('div');
            userElement.className = 'border rounded-lg p-4';
            
            userElement.innerHTML = `
                <div class="flex justify-between items-center">
                    <div>
                        <p class="font-semibold">${user.name} (${user.role})</p>
                        <p class="text-sm text-gray-600">${user.email}</p>
                        <p class="text-sm text-gray-600">${user.phone}</p>
                        <p class="text-sm text-gray-600">${user.address}</p>
                    </div>
                    <div class="flex space-x-2">
                        ${user.role !== 'admin' ? `
                            <button onclick="app.promoteToAdmin('${user.id}')" class="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition">
                                <i class="fas fa-user-shield mr-1"></i>Promote to Admin
                            </button>
                        ` : `
                            <button onclick="app.demoteFromAdmin('${user.id}')" class="bg-orange-600 text-white px-3 py-1 rounded text-sm hover:bg-orange-700 transition">
                                <i class="fas fa-user-minus mr-1"></i>Demote to User
                            </button>
                        `}
                        ${user.id !== this.currentUser.id && user.role !== 'admin' ? `
                            <button onclick="app.deleteUser('${user.id}')" class="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition">
                                <i class="fas fa-trash mr-1"></i>Delete
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
            
            userManagementList.appendChild(userElement);
        });
    }

    promoteToAdmin(userId) {
        if (confirm('Are you sure you want to promote this user to admin?')) {
            const user = this.users.find(u => u.id === userId);
            if (user) {
                user.role = 'admin';
                this.saveUsers();
                this.loadUserManagement();
                alert(`${user.name} has been promoted to admin!`);
            }
        }
    }

    demoteFromAdmin(userId) {
        // Prevent demoting yourself
        if (userId === this.currentUser.id) {
            alert('You cannot demote yourself from admin role.');
            return;
        }
        
        // Check if this is the last admin
        const adminCount = this.users.filter(u => u.role === 'admin').length;
        if (adminCount <= 1) {
            alert('You cannot demote the last admin. There must be at least one admin user.');
            return;
        }
        
        if (confirm('Are you sure you want to demote this admin to regular user?')) {
            const user = this.users.find(u => u.id === userId);
            if (user) {
                user.role = 'user';
                this.saveUsers();
                this.loadUserManagement();
                alert(`${user.name} has been demoted to regular user.`);
            }
        }
    }

    // Calendar settings management
    showCalendarSettingsManagement() {
        const settingsSection = document.getElementById('calendarSettingsManagement');
        settingsSection.classList.toggle('hidden');
        
        if (!settingsSection.classList.contains('hidden')) {
            this.loadCalendarSettingsForm();
        }
    }

    loadCalendarSettingsForm() {
        // Populate form with current settings
        document.getElementById('calendarEnabled').checked = this.calendarSettings.enabled;
        document.getElementById('googleApiKey').value = this.calendarSettings.apiKey;
        document.getElementById('googleClientId').value = this.calendarSettings.clientId;
        document.getElementById('calendarId').value = this.calendarSettings.calendarId;
        document.getElementById('autoCreateEvents').checked = this.calendarSettings.autoCreateEvents;
        document.getElementById('eventDuration').value = this.calendarSettings.eventDuration;
        
        // Set reminder checkboxes
        document.getElementById('reminder15').checked = this.calendarSettings.reminderMinutes.includes(15);
        document.getElementById('reminder60').checked = this.calendarSettings.reminderMinutes.includes(60);
        document.getElementById('reminder1440').checked = this.calendarSettings.reminderMinutes.includes(1440);
        
        this.loadAdminEmailsList();
        this.updateAuthStatus();
    }

    saveCalendarSettingsForm() {
        const reminderMinutes = [];
        if (document.getElementById('reminder15').checked) reminderMinutes.push(15);
        if (document.getElementById('reminder60').checked) reminderMinutes.push(60);
        if (document.getElementById('reminder1440').checked) reminderMinutes.push(1440);
        
        this.calendarSettings = {
            enabled: document.getElementById('calendarEnabled').checked,
            apiKey: document.getElementById('googleApiKey').value,
            clientId: document.getElementById('googleClientId').value,
            calendarId: document.getElementById('calendarId').value || 'primary',
            autoCreateEvents: document.getElementById('autoCreateEvents').checked,
            eventDuration: parseInt(document.getElementById('eventDuration').value),
            reminderMinutes: reminderMinutes,
            adminEmails: this.calendarSettings.adminEmails
        };
        
        this.saveCalendarSettings();
        alert('Calendar settings saved successfully!');
    }

    loadAdminEmailsList() {
        const adminEmailsList = document.getElementById('adminEmailsList');
        adminEmailsList.innerHTML = '';
        
        this.calendarSettings.adminEmails.forEach(email => {
            const emailElement = document.createElement('div');
            emailElement.className = 'flex justify-between items-center bg-gray-50 p-2 rounded';
            emailElement.innerHTML = `
                <span class="text-sm">${email}</span>
                <button onclick="app.removeAdminEmail('${email}')" class="text-red-600 hover:text-red-800">
                    <i class="fas fa-times"></i>
                </button>
            `;
            adminEmailsList.appendChild(emailElement);
        });
    }

    addAdminEmail() {
        const emailInput = document.getElementById('adminEmailToAdd');
        const email = emailInput.value.trim();
        
        if (!email) {
            alert('Please enter an email address');
            return;
        }
        
        if (!this.isValidEmail(email)) {
            alert('Please enter a valid email address');
            return;
        }
        
        if (this.calendarSettings.adminEmails.includes(email)) {
            alert('This email is already added');
            return;
        }
        
        this.calendarSettings.adminEmails.push(email);
        this.saveCalendarSettings();
        this.loadAdminEmailsList();
        emailInput.value = '';
    }

    removeAdminEmail(email) {
        this.calendarSettings.adminEmails = this.calendarSettings.adminEmails.filter(e => e !== email);
        this.saveCalendarSettings();
        this.loadAdminEmailsList();
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // Service management functions
    showServiceManagement() {
        const serviceSection = document.getElementById('serviceManagement');
        
        if (!serviceSection) {
            alert('Service management section not found!');
            return;
        }
        
        // Hide all other management sections first
        document.getElementById('timeSlotManagement').classList.add('hidden');
        document.getElementById('galleryManagement').classList.add('hidden');
        document.getElementById('websiteSettingsManagement').classList.add('hidden');
        document.getElementById('calendarSettingsManagement').classList.add('hidden');
        document.getElementById('adminUserManagement').classList.add('hidden');
        
        // Toggle service management section
        serviceSection.classList.toggle('hidden');
        
        if (!serviceSection.classList.contains('hidden')) {
            this.loadServicesList();
        }
    }

    loadServicesList() {
        const servicesList = document.getElementById('servicesList');
        servicesList.innerHTML = '';
        
        this.services.forEach(service => {
            const serviceElement = document.createElement('div');
            serviceElement.className = `border rounded-lg p-4 ${service.isActive ? 'bg-white' : 'bg-gray-100'}`;
            
            serviceElement.innerHTML = `
                <div class="flex justify-between items-start mb-3">
                    <div class="flex-1">
                        <h6 class="font-semibold text-lg">${service.name}</h6>
                        <p class="text-blue-600 font-bold">MYR ${service.price}</p>
                        <p class="text-sm text-gray-600">${service.duration} minutes</p>
                        <p class="text-sm text-gray-700 mt-2">${service.description}</p>
                        <div class="mt-2">
                            ${service.features.map(feature => `<span class="inline-block bg-gray-200 text-xs px-2 py-1 rounded mr-1 mb-1">${feature}</span>`).join('')}
                        </div>
                    </div>
                    <div class="flex flex-col space-y-2 ml-4">
                        ${service.isDefault ? '<span class="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Default</span>' : ''}
                        <button onclick="app.editService('${service.id}')" class="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600 transition">
                            <i class="fas fa-edit mr-1"></i>Edit
                        </button>
                        <button onclick="app.toggleServiceStatus('${service.id}')" class="${service.isActive ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-500 hover:bg-green-600'} text-white px-3 py-1 rounded text-sm transition">
                            <i class="fas fa-${service.isActive ? 'pause' : 'play'} mr-1"></i>${service.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        ${!service.isDefault ? `
                            <button onclick="app.deleteService('${service.id}')" class="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition">
                                <i class="fas fa-trash mr-1"></i>Delete
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
            
            servicesList.appendChild(serviceElement);
        });
    }

    addService() {
        const name = document.getElementById('serviceName').value.trim();
        const price = parseFloat(document.getElementById('servicePrice').value);
        const duration = parseInt(document.getElementById('serviceDuration').value);
        const description = document.getElementById('serviceDescription').value.trim();
        const featuresText = document.getElementById('serviceFeatures').value.trim();
        
        if (!name || !price || !duration || !description) {
            alert('Please fill in all required fields');
            return;
        }
        
        const features = featuresText.split('\n').filter(f => f.trim()).map(f => f.trim());
        
        const newService = {
            id: 'service-' + Date.now(),
            name: name,
            price: price,
            currency: 'MYR',
            description: description,
            duration: duration,
            features: features.length > 0 ? features : ['Standard service'],
            isActive: true,
            isDefault: false
        };
        
        this.services.push(newService);
        this.saveServices();
        this.loadServicesList();
        
        // Clear form
        document.getElementById('serviceName').value = '';
        document.getElementById('servicePrice').value = '';
        document.getElementById('serviceDuration').value = '';
        document.getElementById('serviceDescription').value = '';
        document.getElementById('serviceFeatures').value = '';
        
        alert('Service added successfully!');
    }

    editService(serviceId) {
        const service = this.services.find(s => s.id === serviceId);
        if (!service) return;
        
        // Populate form with service data
        document.getElementById('serviceName').value = service.name;
        document.getElementById('servicePrice').value = service.price;
        document.getElementById('serviceDuration').value = service.duration;
        document.getElementById('serviceDescription').value = service.description;
        document.getElementById('serviceFeatures').value = service.features.join('\n');
        
        // Change button to update
        const addBtn = document.getElementById('addService');
        addBtn.textContent = 'Update Service';
        addBtn.onclick = () => this.updateService(serviceId);
        
        // Scroll to form
        document.getElementById('serviceName').scrollIntoView({ behavior: 'smooth' });
    }

    updateService(serviceId) {
        const service = this.services.find(s => s.id === serviceId);
        if (!service) return;
        
        const name = document.getElementById('serviceName').value.trim();
        const price = parseFloat(document.getElementById('servicePrice').value);
        const duration = parseInt(document.getElementById('serviceDuration').value);
        const description = document.getElementById('serviceDescription').value.trim();
        const featuresText = document.getElementById('serviceFeatures').value.trim();
        
        if (!name || !price || !duration || !description) {
            alert('Please fill in all required fields');
            return;
        }
        
        const features = featuresText.split('\n').filter(f => f.trim()).map(f => f.trim());
        
        service.name = name;
        service.price = price;
        service.duration = duration;
        service.description = description;
        service.features = features.length > 0 ? features : ['Standard service'];
        
        this.saveServices();
        this.loadServicesList();
        
        // Reset button
        const addBtn = document.getElementById('addService');
        addBtn.innerHTML = '<i class="fas fa-plus mr-2"></i>Add Service';
        addBtn.onclick = () => this.addService();
        
        // Clear form
        document.getElementById('serviceName').value = '';
        document.getElementById('servicePrice').value = '';
        document.getElementById('serviceDuration').value = '';
        document.getElementById('serviceDescription').value = '';
        document.getElementById('serviceFeatures').value = '';
        
        alert('Service updated successfully!');
    }

    toggleServiceStatus(serviceId) {
        const service = this.services.find(s => s.id === serviceId);
        if (!service) return;
        
        service.isActive = !service.isActive;
        this.saveServices();
        this.loadServicesList();
    }

    deleteService(serviceId) {
        if (confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
            this.services = this.services.filter(s => s.id !== serviceId);
            this.saveServices();
            this.loadServicesList();
            alert('Service deleted successfully!');
        }
    }

    // Google Calendar API integration
    initGoogleCalendarAPI() {
        // In a real implementation, you would:
        // 1. Load Google API client library
        // 2. Set up OAuth2 authentication
        // 3. Initialize Calendar API
        
        // For demo purposes, we'll simulate the API
        this.googleCalendarAuthenticated = false;
        this.updateAuthStatus();
    }

    authenticateWithGoogle() {
        // Simulated authentication
        const apiKey = document.getElementById('googleApiKey').value;
        const clientId = document.getElementById('googleClientId').value;
        
        if (!apiKey || !clientId) {
            alert('Please enter both Google API Key and Client ID');
            return;
        }
        
        // Simulate authentication process
        this.showAuthStatus('Authenticating...', 'bg-yellow-100 text-yellow-700');
        
        setTimeout(() => {
            this.googleCalendarAuthenticated = true;
            this.showAuthStatus('Successfully authenticated with Google Calendar!', 'bg-green-100 text-green-700');
            this.calendarSettings.enabled = true;
            this.saveCalendarSettings();
        }, 2000);
    }

    showAuthStatus(message, className) {
        const authStatus = document.getElementById('authStatus');
        authStatus.textContent = message;
        authStatus.className = `text-sm p-2 rounded ${className}`;
        authStatus.classList.remove('hidden');
        
        if (message.includes('Successfully')) {
            setTimeout(() => {
                authStatus.classList.add('hidden');
            }, 3000);
        }
    }

    updateAuthStatus() {
        const authStatus = document.getElementById('authStatus');
        if (this.googleCalendarAuthenticated) {
            authStatus.textContent = 'Connected to Google Calendar';
            authStatus.className = 'text-sm p-2 rounded bg-green-100 text-green-700';
            authStatus.classList.remove('hidden');
        } else {
            authStatus.classList.add('hidden');
        }
    }

    async createCalendarEvent(booking) {
        if (!this.calendarSettings.enabled || !this.calendarSettings.autoCreateEvents || !this.googleCalendarAuthenticated) {
            console.log('Calendar integration not enabled or not authenticated');
            return;
        }
        
        // In a real implementation, this would create an actual Google Calendar event
        const eventData = {
            summary: `Car Wash - ${booking.serviceType.charAt(0).toUpperCase() + booking.serviceType.slice(1)}`,
            description: `Customer: ${booking.customerName}\nEmail: ${booking.customerEmail}\nPhone: ${booking.customerPhone}\nCar: ${booking.carModel}\nService: ${booking.serviceType}\nPrice: $${booking.price}`,
            start: {
                dateTime: `${booking.date}T${booking.time}:00`,
                timeZone: 'America/New_York'
            },
            end: {
                dateTime: this.calculateEndTime(booking.date, booking.time),
                timeZone: 'America/New_York'
            },
            reminders: {
                useDefault: false,
                overrides: this.calendarSettings.reminderMinutes.map(minutes => ({
                    method: 'email',
                    minutes: minutes
                }))
            }
        };
        
        // Simulate API call
        console.log('Creating calendar event:', eventData);
        
        // In production, you would make an actual API call:
        // const response = await gapi.client.calendar.events.insert({
        //     calendarId: this.calendarSettings.calendarId,
        //     resource: eventData
        // });
        
        // Share event with all admin emails
        this.shareEventWithAdmins(booking, eventData);
        
        return { success: true, eventId: 'demo-event-' + Date.now() };
    }

    calculateEndTime(date, time) {
        const startTime = new Date(`${date}T${time}:00`);
        const endTime = new Date(startTime.getTime() + (this.calendarSettings.eventDuration * 60000));
        return endTime.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:MM
    }

    shareEventWithAdmins(booking, eventData) {
        // In a real implementation, this would share the calendar event with all admin emails
        console.log(`Sharing event with admins: ${this.calendarSettings.adminEmails.join(', ')}`);
        
        // For demo purposes, we'll just log the sharing action
        this.calendarSettings.adminEmails.forEach(email => {
            console.log(`Event shared with admin: ${email}`);
        });
    }

    // Google Drive integration
    initGoogleDrivePicker() {
        // In a real implementation, you would need to:
        // 1. Set up Google Cloud Project
        
        // Create a simple modal to select images
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        modal.innerHTML = `
            <div class="bg-white rounded-lg p-6 max-w-2xl w-full max-h-96 overflow-y-auto">
                <h3 class="text-xl font-bold mb-4">Select from Google Drive</h3>
                <div class="grid grid-cols-2 gap-4">
                    ${simulatedImages.map((img, index) => `
                        <div class="cursor-pointer border rounded-lg p-2 hover:bg-gray-100" onclick="app.selectGoogleDriveImage('${img.url}', '${img.name}')">
                            <img src="${img.url}" alt="${img.name}" class="w-full h-24 object-cover rounded mb-2">
                            <p class="text-sm text-center">${img.name}</p>
                        </div>
                    `).join('')}
                </div>
                <button onclick="this.parentElement.parentElement.remove()" class="mt-4 bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition">
                    Cancel
                </button>
            </div>
        `;
        
        document.body.appendChild(modal);
    }

    selectGoogleDriveImage(url, name) {
        document.getElementById('newImageUrl').value = url;
        document.getElementById('newImageTitle').value = name.replace(/\.[^/.]+$/, ''); // Remove file extension
        
        // Remove modal
        const modal = document.querySelector('.fixed.inset-0');
        if (modal) modal.remove();
    }

    // Admin gallery management
    showGalleryManagement() {
        const managementSection = document.getElementById('galleryManagement');
        managementSection.classList.toggle('hidden');
        
        if (!managementSection.classList.contains('hidden')) {
            this.loadAdminGallery();
        }
    }

    loadAdminGallery() {
        const adminGalleryGrid = document.getElementById('adminGalleryGrid');
        adminGalleryGrid.innerHTML = '';
        
        this.galleryImages.forEach(image => {
            const imageElement = document.createElement('div');
            imageElement.className = 'relative group';
            
            imageElement.innerHTML = `
                <div class="relative overflow-hidden rounded-lg">
                    <img src="${image.url}" alt="${image.title}" class="w-full h-32 object-cover">
                    <div class="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition duration-300">
                        <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300">
                            <button onclick="app.deleteGalleryImage('${image.id}')" class="bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    ${image.isDefault ? '<div class="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">Default</div>' : '<div class="absolute top-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded">Custom</div>'}
                </div>
                <div class="mt-2">
                    <p class="text-sm font-semibold truncate">${image.title}</p>
                    <p class="text-xs text-gray-500">${image.category}</p>
                </div>
            `;
            
            adminGalleryGrid.appendChild(imageElement);
        });
        
        // Update image count
        document.querySelector('#galleryManagement h5').textContent = `Gallery Images (${this.galleryImages.length})`;
    }

    addGalleryImage(url, title, category) {
        if (!url || !title) {
            alert('Please fill in both image URL and title');
            return;
        }
        
        const newImage = {
            id: 'img-' + Date.now(),
            url: url,
            title: title,
            category: category,
            isDefault: false
        };
        
        this.galleryImages.push(newImage);
        this.saveGalleryImages();
        this.loadAdminGallery();
        this.renderPublicGallery();
        
        // Clear form
        document.getElementById('newImageUrl').value = '';
        document.getElementById('newImageTitle').value = '';
        
        alert('Image added successfully!');
    }

    deleteGalleryImage(imageId) {
        if (confirm('Are you sure you want to delete this image?')) {
            this.galleryImages = this.galleryImages.filter(img => img.id !== imageId);
            this.saveGalleryImages();
            this.loadAdminGallery();
            this.renderPublicGallery();
        }
    }

    clearCustomImages() {
        if (confirm('Are you sure you want to delete all custom images? This will only keep the default gallery images.')) {
            this.galleryImages = this.galleryImages.filter(img => img.isDefault);
            this.saveGalleryImages();
            this.loadAdminGallery();
            this.renderPublicGallery();
        }
    }

    resetToDefault() {
        if (confirm('Are you sure you want to reset the gallery to default images? This will delete all custom images.')) {
            localStorage.removeItem('galleryImages');
            this.galleryImages = this.loadGalleryImages();
            this.loadAdminGallery();
            this.renderPublicGallery();
        }
    }

    renderPublicGallery() {
        // Update the public gallery section
        const gallerySection = document.querySelector('#gallery .grid');
        if (!gallerySection) return;
        
        // Group images by category
        const categories = {
            'basic': { name: 'Basic Wash', images: [] },
            'premium': { name: 'Premium Wash', images: [] },
            'deluxe': { name: 'Deluxe Wash & Wax', images: [] },
            'full': { name: 'Full Detail', images: [] },
            'before-after': { name: 'Before & After', images: [] },
            'special': { name: 'Special Services', images: [] }
        };
        
        this.galleryImages.forEach(image => {
            if (categories[image.category]) {
                categories[image.category].images.push(image);
            }
        });
        
        // Generate gallery HTML
        let galleryHtml = '';
        Object.entries(categories).forEach(([key, category]) => {
            if (category.images.length > 0) {
                galleryHtml += `
                    <div class="gallery-item">
                        <h4 class="text-lg font-semibold mb-3 text-blue-600">${category.name}</h4>
                        <div class="space-y-3">
                            ${category.images.map(image => `
                                <div class="relative overflow-hidden rounded-lg">
                                    <img src="${image.url}" alt="${image.title}" class="w-full h-48 object-cover hover:scale-105 transition duration-300">
                                    <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                                        <p class="text-white text-sm">${image.title}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }
        });
        
        gallerySection.innerHTML = galleryHtml;
    }

    // Admin functions
    showAdminDashboard() {
        // Check if user is admin
        if (!this.currentUser || this.currentUser.role !== 'admin') {
            alert('Access denied. Admin privileges required.');
            return;
        }
        
        const adminContent = document.getElementById('adminContent');
        adminContent.classList.remove('hidden');
        
        const allBookingsHtml = this.bookings.map(booking => {
            const user = this.users.find(u => u.id === booking.userId);
            return `
                <div class="border rounded-lg p-4 mb-3">
                    <div class="flex justify-between items-center">
                        <div>
                            <h4 class="font-semibold">${booking.customerName} - ${booking.customerEmail}</h4>
                            <p class="text-gray-600">${booking.date} at ${booking.time}</p>
                            <p class="text-gray-600">${booking.carModel} - ${booking.serviceType}</p>
                            <p class="text-gray-600">${booking.customerAddress}</p>
                            <p class="text-blue-600 font-semibold">MYR ${booking.price}</p>
                            <p class="text-sm text-gray-500">User: ${user ? user.name : 'Unknown'}</p>
                        </div>
                        <button onclick="app.cancelBooking('${booking.id}')" class="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition">
                            Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');
        
        adminContent.innerHTML = `
            <h4 class="text-xl font-semibold mb-4">All Bookings (${this.bookings.length})</h4>
            ${allBookingsHtml || '<p class="text-gray-500">No bookings found.</p>'}
            <div class="mt-6">
                <h5 class="text-lg font-semibold mb-3">Email Notifications (${JSON.parse(localStorage.getItem('sentEmails') || '[]').length})</h5>
                <div class="space-y-2 max-h-40 overflow-y-auto">
                    ${JSON.parse(localStorage.getItem('sentEmails') || '[]').slice(-5).reverse().map(email => `
                        <div class="border rounded p-2 text-sm">
                            <div class="flex justify-between items-center">
                                <div>
                                    <p class="font-semibold">${email.subject}</p>
                                    <p class="text-gray-600">To: ${email.to}</p>
                                    <p class="text-gray-500">${new Date(email.sentAt).toLocaleString()}</p>
                                </div>
                                <span class="text-xs px-2 py-1 rounded ${email.type === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}">
                                    ${email.type}
                                </span>
                            </div>
                        </div>
                    `).join('') || '<p class="text-gray-500">No emails sent yet.</p>'}
                </div>
            </div>
        `;
    }

    deleteUser(userId) {
        if (confirm('Are you sure you want to delete this user and all their bookings?')) {
            // Remove user's bookings
            this.bookings = this.bookings.filter(booking => booking.userId !== userId);
            this.saveBookings();
            
            // Remove user
            this.users = this.users.filter(user => user.id !== userId);
            this.saveUsers();
            
            // Refresh admin dashboard
            this.showAdminDashboard();
        }
    }

    // Email notification system
    sendBookingConfirmationEmail(booking) {
        // In a real application, this would use a backend service like SendGrid, Mailgun, or AWS SES
        // For demo purposes, we'll simulate the email and show a confirmation
        
        const emailContent = `
            Dear ${booking.customerName},
            
            Thank you for booking with Sparkle Wash!
            
            Booking Details:
            - Service: ${booking.serviceType.charAt(0).toUpperCase() + booking.serviceType.slice(1)} Wash
            - Date: ${booking.date}
            - Time: ${booking.time}
            - Car: ${booking.carModel}
            - Price: $${booking.price}
            - Address: ${booking.customerAddress}
            
            Please arrive 10 minutes before your scheduled time.
            We'll send you a reminder 24 hours before your appointment.
            
            If you need to cancel or reschedule, please contact us at:
            Phone: 555-0123
            Email: support@sparklewash.com
            
            We look forward to serving you!
            
            Best regards,
            The Sparkle Wash Team
        `;
        
        // Simulate sending email (in production, this would be an API call)
        console.log('CUSTOMER EMAIL:', emailContent);
        
        // Store email for demo purposes
        const emails = JSON.parse(localStorage.getItem('sentEmails') || '[]');
        emails.push({
            type: 'customer',
            to: booking.customerEmail,
            subject: 'Sparkle Wash - Booking Confirmation',
            content: emailContent,
            sentAt: new Date().toISOString(),
            bookingId: booking.id
        });
        localStorage.setItem('sentEmails', JSON.stringify(emails));
        
        // Show email sent notification
        this.showEmailNotification('Confirmation email sent to customer!');
    }

    sendAdminNotificationEmail(booking) {
        // Find admin users
        const adminUsers = this.users.filter(user => user.role === 'admin');
        
        if (adminUsers.length === 0) {
            console.log('No admin users found for notification');
            return;
        }
        
        const emailContent = `
            New Booking Alert!
            
            A new booking has been made:
            
            Customer Details:
            - Name: ${booking.customerName}
            - Email: ${booking.customerEmail}
            - Phone: ${booking.customerPhone}
            - Address: ${booking.customerAddress}
            
            Booking Details:
            - Service: ${booking.serviceType.charAt(0).toUpperCase() + booking.serviceType.slice(1)} Wash
            - Date: ${booking.date}
            - Time: ${booking.time}
            - Car: ${booking.carModel}
            - Price: $${booking.price}
            - Booking ID: ${booking.id}
            - Created: ${booking.createdAt}
            
            Please check the admin dashboard for more details.
        `;
        
        // Send to all admin users
        adminUsers.forEach(admin => {
            console.log(`ADMIN EMAIL to ${admin.email}:`, emailContent);
            
            // Store email for demo purposes
            const emails = JSON.parse(localStorage.getItem('sentEmails') || '[]');
            emails.push({
                type: 'admin',
                to: admin.email,
                subject: 'New Booking Alert - Sparkle Wash',
                content: emailContent,
                sentAt: new Date().toISOString(),
                bookingId: booking.id
            });
            localStorage.setItem('sentEmails', JSON.stringify(emails));
        });
        
        // Show email sent notification
        this.showEmailNotification('Admin notification sent!');
    }

    showEmailNotification(message) {
        // Create a temporary notification element
        const notification = document.createElement('div');
        notification.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 slide-in';
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas fa-envelope mr-2"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Reminder system
    scheduleReminder(booking) {
        const bookingDateTime = new Date(`${booking.date} ${booking.time}`);
        const reminderTime = new Date(bookingDateTime.getTime() - 24 * 60 * 60 * 1000); // 24 hours before
        
        // In a real app, this would send an email/SMS
        console.log(`Reminder scheduled for ${booking.customerEmail} at ${reminderTime}`);
        
        // Store reminder for demo purposes
        const reminders = JSON.parse(localStorage.getItem('reminders') || '[]');
        reminders.push({
            bookingId: booking.id,
            reminderTime: reminderTime.toISOString(),
            sent: false
        });
        localStorage.setItem('reminders', JSON.stringify(reminders));
    }

    setupReminders() {
        // Check for pending reminders every minute
        setInterval(() => {
            const reminders = JSON.parse(localStorage.getItem('reminders') || '[]');
            const now = new Date();
            
            reminders.forEach(reminder => {
                if (!reminder.sent && new Date(reminder.reminderTime) <= now) {
                    const booking = this.bookings.find(b => b.id === reminder.bookingId);
                    if (booking) {
                        this.sendReminder(booking);
                        reminder.sent = true;
                    }
                }
            });
            
            localStorage.setItem('reminders', JSON.stringify(reminders));
        }, 60000); // Check every minute
    }

    sendReminder(booking) {
        // In a real app, this would send an actual email/SMS
        console.log(`REMINDER: ${booking.customerName}, your car wash appointment is tomorrow at ${booking.time}`);
        
        // Show browser notification
        if (Notification.permission === 'granted') {
            new Notification('Car Wash Reminder', {
                body: `Your appointment is tomorrow at ${booking.time}`,
                icon: 'https://cdn-icons-png.flaticon.com/512/3081/3081339.png'
            });
        }
    }

    // Utility functions
    formatDate(date) {
        return date.toISOString().split('T')[0];
    }

    saveBookings() {
        localStorage.setItem('carWashBookings', JSON.stringify(this.bookings));
    }

    loadBookings() {
        const saved = localStorage.getItem('carWashBookings');
        return saved ? JSON.parse(saved) : [];
    }

    showSuccessModal() {
        document.getElementById('successModal').classList.remove('hidden');
    }

    attachEventListeners() {
        // Auth event listeners
        document.getElementById('loginBtn').addEventListener('click', () => {
            document.getElementById('loginModal').classList.remove('hidden');
        });
        
        document.getElementById('signupBtn').addEventListener('click', () => {
            document.getElementById('signupModal').classList.remove('hidden');
        });
        
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });
        
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            
            const result = this.login(email, password);
            if (result.success) {
                closeLoginModal();
                alert(`Welcome back, ${result.user.name}!`);
            } else {
                alert(result.message);
            }
        });
        
        document.getElementById('signupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const userData = {
                name: document.getElementById('signupName').value,
                email: document.getElementById('signupEmail').value,
                phone: document.getElementById('signupPhone').value,
                address: document.getElementById('signupAddress').value,
                password: document.getElementById('signupPassword').value,
                confirmPassword: document.getElementById('signupConfirmPassword').value
            };
            
            const result = this.signup(userData);
            if (result.success) {
                closeSignupModal();
                alert(`Welcome to Sparkle Wash, ${result.user.name}!`);
            } else {
                alert(result.message);
            }
        });
        
        // Month navigation
        document.getElementById('prevMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });
        
        document.getElementById('nextMonth').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });
        
        // Forgot password form
        document.getElementById('forgotPasswordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('resetEmail').value;
            const result = this.requestPasswordReset(email);
            if (result.success) {
                closeForgotPasswordModal();
                alert(result.message);
            } else {
                alert(result.message);
            }
        });
        
        // Password reset form
        document.getElementById('passwordResetForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const token = document.getElementById('resetToken').value;
            const email = document.getElementById('resetEmail').value;
            const newPassword = document.getElementById('newPassword').value;
            const confirmPassword = document.getElementById('confirmNewPassword').value;
            
            if (newPassword !== confirmPassword) {
                alert('Passwords do not match!');
                return;
            }
            
            const result = this.resetPassword(token, email, newPassword);
            if (result.success) {
                closePasswordResetModal();
                alert('Password reset successfully! You can now login with your new password.');
            } else {
                alert(result.message);
            }
        });
        
        // Booking form
        document.getElementById('bookingDetailsForm').addEventListener('submit', (e) => {
            this.handleBookingSubmit(e);
        });
        
        // Admin buttons
        document.getElementById('viewAllBookings').addEventListener('click', () => {
            this.showAdminDashboard();
        });
        
        document.getElementById('manageSlots').addEventListener('click', () => {
            this.showTimeSlotManagement();
        });
        
        document.getElementById('manageGallery').addEventListener('click', () => {
            this.showGalleryManagement();
        });
        
        document.getElementById('websiteSettings').addEventListener('click', () => {
            this.showWebsiteSettingsManagement();
        });
        
        document.getElementById('calendarSettings').addEventListener('click', () => {
            this.showCalendarSettingsManagement();
        });
        
        document.getElementById('userManagement').addEventListener('click', () => {
            this.showAdminUserManagement();
        });
        
        document.getElementById('serviceManagementBtn').addEventListener('click', () => {
            this.showServiceManagement();
        });
        
        // Service management event listeners
        document.getElementById('addService').addEventListener('click', () => {
            this.addService();
        });
        
        // Calendar settings event listeners
        document.getElementById('saveCalendarSettings').addEventListener('click', () => {
            this.saveCalendarSettingsForm();
        });
        
        document.getElementById('authenticateGoogle').addEventListener('click', () => {
            this.authenticateWithGoogle();
        });
        
        document.getElementById('addAdminEmail').addEventListener('click', () => {
            this.addAdminEmail();
        });
        
        document.getElementById('adminEmailToAdd').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addAdminEmail();
            }
        });
        
        // Website settings event listeners
        document.getElementById('saveWebsiteSettings').addEventListener('click', () => {
            this.saveWebsiteSettingsForm();
        });
        
        // Gallery management event listeners
        document.getElementById('addGalleryImage').addEventListener('click', () => {
            const url = document.getElementById('newImageUrl').value;
            const title = document.getElementById('newImageTitle').value;
            const category = document.getElementById('newImageCategory').value;
            
            this.addGalleryImage(url, title, category);
        });
        
        document.getElementById('clearCustomImages').addEventListener('click', () => {
            this.clearCustomImages();
        });
        
        document.getElementById('resetToDefault').addEventListener('click', () => {
            this.resetToDefault();
        });
        
        // Time slot management event listeners
        document.getElementById('loadDaySlots').addEventListener('click', () => {
            const dateStr = document.getElementById('slotManagementDate').value;
            this.loadDayTimeSlots(dateStr);
        });
        
        document.getElementById('slotManagementDate').addEventListener('change', (e) => {
            this.loadDayTimeSlots(e.target.value);
        });
        
        document.getElementById('markAllUnavailable').addEventListener('click', () => {
            const dateStr = document.getElementById('slotManagementDate').value;
            if (dateStr && confirm('Mark all available slots as unavailable?')) {
                this.markAllSlots(dateStr, 'unavailable');
            }
        });
        
        document.getElementById('markAllAvailable').addEventListener('click', () => {
            const dateStr = document.getElementById('slotManagementDate').value;
            if (dateStr && confirm('Mark all unavailable slots as available?')) {
                this.markAllSlots(dateStr, 'available');
            }
        });
        
        document.getElementById('addCustomSlot').addEventListener('click', () => {
            document.getElementById('customSlotForm').classList.toggle('hidden');
        });
        
        document.getElementById('saveCustomSlot').addEventListener('click', () => {
            const dateStr = document.getElementById('slotManagementDate').value;
            const startTime = document.getElementById('customStartTime').value;
            const endTime = document.getElementById('customEndTime').value;
            
            if (!dateStr || !startTime || !endTime) {
                alert('Please fill in all fields');
                return;
            }
            
            if (startTime >= endTime) {
                alert('End time must be after start time');
                return;
            }
            
            this.addCustomTimeSlot(dateStr, startTime, endTime);
        });
        
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
}

// Initialize the application
const app = new CarWashBooking();

// Initialize Google APIs
app.initGoogleDrivePicker();
app.initGoogleCalendarAPI();

// Global functions for modals
function closeModal() {
    document.getElementById('successModal').classList.add('hidden');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.add('hidden');
    document.getElementById('loginForm').reset();
}

function closeSignupModal() {
    document.getElementById('signupModal').classList.add('hidden');
    document.getElementById('signupForm').reset();
}

function showLogin() {
    closeSignupModal();
    document.getElementById('loginModal').classList.remove('hidden');
}

function showSignup() {
    closeLoginModal();
    document.getElementById('signupModal').classList.remove('hidden');
}

function showForgotPassword() {
    document.getElementById('loginModal').classList.add('hidden');
    document.getElementById('forgotPasswordModal').classList.remove('hidden');
}

function closeForgotPasswordModal() {
    document.getElementById('forgotPasswordModal').classList.add('hidden');
    document.getElementById('loginModal').classList.remove('hidden');
}

function closePasswordResetModal() {
    document.getElementById('passwordResetModal').classList.add('hidden');
    // Clear URL parameters
    window.history.replaceState({}, document.title, window.location.pathname);
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.add('hidden');
    document.getElementById('loginForm').reset();
}

function closeSignupModal() {
    document.getElementById('signupModal').classList.add('hidden');
    document.getElementById('signupForm').reset();
}

// Smooth scrolling for navigation
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});
