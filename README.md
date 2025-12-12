# Event Horizon

## Motivation
Event Horizon was created to address the complexities of managing events, academic working groups, and vendor participation in educational institutions. The platform aims to:
- Streamline event registration and management processes
- Prevent scheduling conflicts through intelligent double-booking prevention
- Enable academic working groups (AWGs) to create and manage their own events
- Provide a centralized system for reporting and resolving event-related issues
- Enhance user experience through automated notifications and real-time updates

By automating and centralizing these processes, Event Horizon saves time, reduces errors, and enhances satisfaction for students, staff, vendors, and event organizers.

---

## Build Status
The current build of Event Horizon is **stable** with all core features implemented and functional.

### Known Issues and Future Enhancements:
- **Performance**: Occasional delays in court availability queries under high server load
- **Analytics**: Enhanced data visualization for vendor engagement metrics planned for future release
- **Mobile Optimization**: Some complex forms need better responsive design for smaller screens
- **Export Features**: Excel export functionality could benefit from additional formatting options
- **Notification Delivery**: Edge cases where notifications may not be delivered if user has multiple tabs open
- **File Upload**: Large document uploads (>10MB) may timeout on slower connections

---

## Code Style
The project follows these coding conventions:
- **JavaScript Style**: StandardJS for consistent formatting
- **Naming Conventions**: 
  - camelCase for variables and functions (e.g., `getUserProfile`, `eventName`)
  - PascalCase for React components and models (e.g., `EventCard`, `User`)
  - kebab-case for file names (e.g., `event-controller.js`)
- **Import Order**: Third-party imports first, then local imports
- **Async/Await**: Preferred over promise chains for asynchronous operations
- **Error Handling**: All async functions wrapped in try-catch blocks with proper error responses

---

## Screenshots
Home Page
![alt text](image.png)
*Main landing page showcasing upcoming events and platform features*

Event Registration
![alt text](image-1.png)

*User-friendly event registration interface with real-time availability checking*

AWG Profile
![alt text](image-2.png)
*Academic Working Group profile with event listings and join functionality*

Complaint Management
![alt text](image-3.png)
*Events Office dashboard for managing event complaints and issues*

Vendor Polls
![alt text](image-4.png)
*Comprehensive analytics showing event participation, vendor engagement, and sales reports*

---

## Tech/Framework Used
**Backend:**
- Node.js & Express.js - Server framework
- MongoDB & Mongoose - Database and ODM
- JWT (jsonwebtoken) - Authentication
- Bcrypt - Password hashing
- Joi - Input validation
- Nodemailer - Email notifications
- Multer - File upload handling
- Stripe - Payment processing

**Frontend:**
- React.js - UI framework
- TypeScript - Type safety
- Vite - Build tool and dev server
- Material-UI (MUI) - Component library
- Axios - HTTP client
- React Router - Navigation

**Development Tools:**
- Nodemon - Auto-restart during development
- ESLint - Code linting

---

## Features

### Core Event Management
- Create and manage events, workshops, conferences, and trips
- Registration deadline enforcement
- Capacity management with automatic closure when full
- Event visibility controls based on user roles
- QR code generation for event check-ins
- Excel export for attendee lists

### **NEW: Double Booking Prevention System**
- Automatically detects scheduling conflicts when users register for events
- Prevents registration if user is already enrolled in another event on the same day
- Time-based conflict detection for events with specific start times and durations
- Real-time validation during registration process

### **NEW: Academic Working Groups (AWG)**
- Professors can create AWG registration requests
- Events Office approval workflow for AWG applications
- AWG profiles accessible via "Check out [AWG name]" links
- AWGs can create and manage their own events
- Students, staff, TAs, and professors can join AWG events
- AWG email verification system

### **NEW: Event Complaint System**
- Users can report issues with events through dedicated complaint forms
- Categorized complaints (logistics, content, venue, safety, accessibility, other)
- Events Office dashboard for managing and responding to complaints
- Status tracking (pending, under review, resolved, rejected)
- Automated notifications to Events Office when complaints are submitted
- Complaint history tracking for users

### User Management & Authentication
- Role-based access control (student, staff, professor, TA, vendor, AWG, events_office)
- Secure JWT authentication
- Email verification for students and AWGs
- Profile management with customizable information

### Court & Session Management
- View and book available courts by type, date, and time
- Real-time availability checking
- Session scheduling with conflict detection

### Vendor & Bazaar Management
- Vendor applications for loyalty programs and bazaars
- Document upload and verification system
- Booth applications for events
- Vendor polls for student voting

### Loyalty Program
- GUC Loyalty Program integration
- Points accumulation and redemption
- Vendor participation management
- Student engagement tracking

### Payment & Financial Management
- Stripe integration for secure payments
- Workshop and trip payment processing
- Sales reporting and analytics
- Revenue tracking by event type

### Notification System
- Real-time notifications for event updates
- Email notifications for important actions
- Notification center with read/unread status
- Event reminders before start dates

### NEW: AI Chatbot
- Context-aware chatbot for user assistance
- Event information lookup
- FAQ responses
- Natural language processing

---  

## Code Examples

### 1. Double Booking Prevention with Schedule Conflict Detection
```javascript
// Check for schedule conflicts before registration
const eventStartDate = event.startTime || event.date || event.departureDate;
if (eventStartDate) {
  const userRegistrations = await EventRegistration.find({ user: userId }).session(session);
  const registeredEventNames = userRegistrations.map(reg => ({ name: reg.eventName, type: reg.eventType }));
  
  const registeredEvents = await Event.find({
    $or: registeredEventNames.map(e => ({ eventName: e.name, eventType: e.type }))
  }).session(session);

  const conflicts = [];
  const newEventDate = new Date(eventStartDate);
  const newEventDateOnly = new Date(newEventDate.getFullYear(), newEventDate.getMonth(), newEventDate.getDate());

  for (const regEvent of registeredEvents) {
    const regEventDate = regEvent.startTime || regEvent.date || regEvent.departureDate;
    if (regEventDate) {
      const regDate = new Date(regEventDate);
      const regDateOnly = new Date(regDate.getFullYear(), regDate.getMonth(), regDate.getDate());
      
      if (regDateOnly.getTime() === newEventDateOnly.getTime()) {
        conflicts.push({
          eventName: regEvent.eventName,
          eventType: regEvent.eventType,
          date: regEventDate
        });
      }
    }
  }

  if (conflicts.length > 0) {
    return res.status(409).json({ 
      message: 'Schedule conflict detected',
      conflicts: conflicts
    });
  }
}
```

### 2. AWG Registration Request Creation
```javascript
export async function createAWGRequest(req, res) {
  try {
    const { value, error } = createAWGRequestSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    if (req.user.role !== 'professor') {
      return res.status(403).json({ message: 'Only professors can create AWG registration requests' });
    }

    const { awgName, visionMission, awgEmail, password } = value;

    // Check if email is already in use
    const existingUser = await User.findOne({ email: awgEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create the AWG request
    const awgRequest = await AWGRequest.create({
      academicAdvisor: req.user.id,
      awgName,
      visionMission: visionMission || '',
      awgEmail,
      passwordHash,
      status: 'pending'
    });

    return res.status(201).json({
      message: 'AWG registration request submitted successfully',
      awgRequest
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}
```

### 3. Event Complaint Submission
```javascript
export async function submitEventComplaint(req, res) {
  try {
    const { eventId } = req.params;
    const { complaintText, category = 'other' } = req.body;
    const userId = req.user.id;

    if (!complaintText || complaintText.trim().length < 10) {
      return res.status(400).json({ 
        message: 'Complaint must be at least 10 characters long' 
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const user = await User.findById(userId);
    if (!['student', 'ta', 'professor', 'staff', 'awg'].includes(user.role)) {
      return res.status(403).json({ 
        message: 'You do not have permission to submit complaints' 
      });
    }

    const complaint = new EventComplaint({
      event: eventId,
      user: userId,
      complaintText: complaintText.trim(),
      category,
      eventName: event.eventName,
      eventType: event.eventType,
      status: 'pending'
    });

    await complaint.save();

    // Notify Events Office
    await createNotificationForEventsOffice(
      'event_complaint_submitted',
      'New Event Complaint',
      `${user.firstName} ${user.lastName} submitted a complaint about "${event.eventName}"`
    );

    res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
```

### 4. JWT Authentication Middleware
```javascript
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}
```

### 5. Registration Deadline Validation
```javascript
// Check if registration deadline has passed
if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
  await session.abortTransaction();
  return res.status(400).json({ 
    message: 'Registration deadline has passed for this event' 
  });
}

// Check event capacity
if (event.capacity && event.participants && event.participants.length >= event.capacity) {
  await session.abortTransaction();
  return res.status(400).json({ 
    message: 'Event is at full capacity' 
  });
}
```

---

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn package manager
- Stripe account (for payment features)
- Gmail account (for email notifications)

### 1. Clone the Repository
```bash
git clone https://github.com/Advanced-Computer-Lab-2025/Event-Horizon.git
cd Event-Horizon
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend
npm install
```

### 4. Set Up Environment Variables

Create a `.env` file in the `backend` directory:
```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
STRIPE_SECRET_KEY=your_stripe_secret_key
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
FRONTEND_URL=http://localhost:5173
```

### 5. Start Development Servers

**Backend:**
```bash
cd backend
npm run dev
```

**Frontend:**
```bash
cd frontend
npm run dev
```

The backend will run on `http://localhost:4000` and frontend on `http://localhost:5173`.

---

## API References

### Authentication Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user with role-based access |
| POST | `/api/auth/login` | Login and receive JWT token |
| GET | `/api/auth/me` | Get current user profile |
| PUT | `/api/auth/profile` | Update user profile |
| GET | `/api/auth/verify-email` | Verify email address |

### Event Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/events` | Get all events with filtering options |
| POST | `/api/events` | Create new event (Events Office only) |
| GET | `/api/events/:id` | Get specific event details |
| PUT | `/api/events/:id` | Update event details |
| DELETE | `/api/events/:id` | Delete event |
| POST | `/api/events/:id/register` | Register for an event |
| GET | `/api/events/:id/registrations` | Get event registrations |

### AWG Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/awg/request` | Professor creates AWG registration request |
| GET | `/api/awg/my-requests` | Get professor's AWG requests |
| GET | `/api/awg/requests` | Events Office gets all AWG requests |
| PUT | `/api/awg/request/:id` | Update AWG request status (approve/reject) |
| GET | `/api/awg/:id` | Get AWG profile details |
| POST | `/api/awg/events` | AWG creates new event |
| GET | `/api/awg/events` | Get AWG's events |

### Complaint Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/events/:eventId/complaints` | Submit complaint about event |
| GET | `/api/my-complaints` | Get user's submitted complaints |
| GET | `/api/complaints` | Events Office gets all complaints |
| GET | `/api/complaints/:id` | Get specific complaint details |
| PUT | `/api/complaints/:id` | Update complaint status |
| DELETE | `/api/complaints/:id` | Delete complaint |

### Payment Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payments/create-intent` | Create Stripe payment intent |
| POST | `/api/payments/register-with-payment` | Register for paid event |
| GET | `/api/payments/my-payments` | Get user's payment history |

### Notification Routes
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/notifications` | Get user's notifications |
| PUT | `/api/notifications/:id/read` | Mark notification as read |
| PUT | `/api/notifications/read-all` | Mark all notifications as read |

---

## Tests

### Authentication Tests (Postman)
![Auth Login Test](https://via.placeholder.com/600x300/4A90E2/FFFFFF?text=POST+/api/auth/login+Test)
**POST** `/api/auth/login` - Tests successful login with valid credentials
```json
{
  "email": "student@guc.edu.eg",
  "password": "password123"
}
```
Expected: 200 OK with JWT token

### Event Registration Test (Postman)
![Event Registration Test](https://via.placeholder.com/600x300/7ED321/FFFFFF?text=POST+/api/events/:id/register+Test)
**POST** `/api/events/:eventId/register` - Tests event registration with conflict detection
```json
{
  "name": "John Doe",
  "email": "john@guc.edu.eg",
  "studentOrStaffId": "12-3456",
  "eventName": "Tech Workshop",
  "eventType": "workshop"
}
```
Expected: 409 Conflict if schedule overlap exists, 201 Created otherwise

### AWG Request Creation Test (Postman)
![AWG Request Test](https://via.placeholder.com/600x300/F5A623/FFFFFF?text=POST+/api/awg/request+Test)
**POST** `/api/awg/request` - Tests AWG registration request by professor
```json
{
  "awgName": "Robotics Club",
  "visionMission": "Promote robotics education",
  "awgEmail": "robotics@guc.edu.eg",
  "password": "securepass123"
}
```
Expected: 201 Created with request details

### Complaint Submission Test (Postman)
![Complaint Test](https://via.placeholder.com/600x300/D0021B/FFFFFF?text=POST+/api/events/:id/complaints+Test)
**POST** `/api/events/:eventId/complaints` - Tests event complaint submission
```json
{
  "complaintText": "The venue was too small for the number of attendees",
  "category": "venue"
}
```
Expected: 201 Created with complaint details

### Get Events with Filters Test (Postman)
![Get Events Test](https://via.placeholder.com/600x300/50E3C2/FFFFFF?text=GET+/api/events+Test)
**GET** `/api/events?eventType=workshop&startDate=2025-01-01&endDate=2025-12-31`
Expected: 200 OK with filtered event list

---

## How to Contribute

We welcome contributions from the community! Here's how you can help improve Event Horizon:

### Areas for Improvement
1. **Mobile Responsiveness**: Some complex forms need better mobile optimization
2. **Performance**: Optimize database queries for large datasets
3. **Testing**: Add unit and integration tests for critical functions
4. **Documentation**: Improve inline code documentation
5. **Accessibility**: Enhance WCAG compliance for better accessibility
6. **UI/UX**: Improve user interface designs and user experience flows
7. **Error Handling**: More graceful error messages for edge cases

### Contribution Process
1. Fork the repository
2. Create a feature branch 
3. Commit your changes 
4. Push to the branch
5. Open a Pull Request

### Code Review Guidelines
- Follow existing code style and conventions
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation if needed

---

## Credits

### Development Team
- Yehia Eltantawi, Loujain Hussein, Hassan Al-Minyawi, Khaled Korayem, Yusuf Zoair, Youssef Sameh, Aly Gaafar, Yaseen Gadalla

### Resources and References
- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Stripe API Documentation](https://stripe.com/docs/api)
- [Material-UI Documentation](https://mui.com/)
- [JWT.io](https://jwt.io/) - JWT token debugging
- [Nodemailer Documentation](https://nodemailer.com/)
- [Stack Overflow](https://stackoverflow.com/) - Problem solving assistance
- YouTube Tutorials:
  - [Net Ninja - MERN Stack Tutorial](https://www.youtube.com/c/TheNetNinja)
  - [Traversy Media - React Crash Course](https://www.youtube.com/c/TraversyMedia)
  - [Web Dev Simplified - Express.js](https://www.youtube.com/c/WebDevSimplified)

---

## License

### Third-Party Licenses

This project uses the following third-party libraries and services:

**Stripe** - [Apache License 2.0](https://github.com/stripe/stripe-node/blob/master/LICENSE)
- Payment processing integration

**Material-UI** - [MIT License](https://github.com/mui/material-ui/blob/master/LICENSE)
- UI component library

**Express.js** - [MIT License](https://github.com/expressjs/express/blob/master/LICENSE)
- Web application framework

**React** - [MIT License](https://github.com/facebook/react/blob/main/LICENSE)
- Frontend framework

**Mongoose** - [MIT License](https://github.com/Automattic/mongoose/blob/master/LICENSE.md)
- MongoDB object modeling

**Nodemailer** - [MIT License](https://github.com/nodemailer/nodemailer/blob/master/LICENSE)
- Email sending functionality

### Project License
This project is licensed under the MIT License - see individual dependencies for their specific license terms.  
