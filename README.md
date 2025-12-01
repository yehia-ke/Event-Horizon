# Event Horizon

## A Little Brief
Event Horizon is a comprehensive event management platform designed to streamline the organization and participation in events, workshops, and loyalty programs. It provides features for managing courts, vendor applications, loyalty programs, and more, ensuring a seamless experience for students, staff, and vendors.

---

## Motivation
The motivation behind Event Horizon was to create a unified platform that simplifies event management for educational institutions and organizations. The goal was to address the challenges of managing courts, vendor participation, loyalty programs, and event scheduling in a single, user-friendly system. By automating and centralizing these processes, Event Horizon aims to save time, reduce errors, and enhance user satisfaction.

---

## Build Status
The current build of Event Horizon is **stable**, with all core features implemented and functional.  
However, the following issues are being tracked for future updates:

- **Bug**: Occasional delays in court availability queries under high load.
- **Enhancement**: Improved analytics visualization for vendor engagement.

---

## Code Style
The project follows the **StandardJS** code style for JavaScript. Contributors are encouraged to adhere to this style to maintain consistency across the codebase.

---

## Tech/Framework Used
- **Backend**: Node.js, Express.js, MongoDB  
- **Frontend**: React.js  
- **Validation**: Joi  
- **Authentication**: JSON Web Tokens (JWT)  
- **Styling**: Shared themes for consistent UI design  

---

## Features

### General Features
- User roles: Students, staff, vendors, and administrators  
- Secure authentication with role-based access control  
- Responsive design for desktop and mobile devices  
- Customizable themes (light and dark modes)  

### Court Management
- View all courts  
- Check court availability by type, date, and time  

### Loyalty Program
- Vendor applications for loyalty programs  
- Cancel participation in loyalty programs  
- Browse active loyalty programs  

### Event Management
- Create and manage events, workshops, and conferences  
- Vendor booth applications for events  
- Polls for students to vote for their favorite vendors  

### Marketing and User Engagement
- Showcase user testimonials  
- Display pricing plans for subscription tiers  
- Highlight platform features  

### Analytics and Reporting
- Generate detailed sales reports  
- Track user activity, event participation, and vendor engagement  
- Visualize data with charts and graphs  

### Vendor Management
- Upload required documents for verification  
- Manage vendor profiles and participation  

### Additional Features
- File uploads for vendor documents and event assets  
- Comprehensive error handling and logging  
- Scalable architecture for high user and event volumes  

---

## Code Examples

Example of the court availability feature:

```javascript
const getAvailableCourtsSchema = Joi.object({
  courtType: Joi.string().required(),
  date: Joi.date().iso().required(),
  time: Joi.string().optional()
});

export async function getAvailableCourts(req, res, next) {
  try {
    const { value, error } = getAvailableCourtsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    const { courtType, date, time } = value;
    const courts = await Court.find({ courtType }).lean();
    const sessionQuery = { court: { $in: courts.map(c => c._id) }, date: new Date(date) };
    if (time) sessionQuery.time = time;

    const bookedSessions = await Session.find(sessionQuery).lean();
    const bookedCourtIds = bookedSessions.map(s => s.court.toString());
    const availableCourts = courts.filter(court => !bookedCourtIds.includes(court._id.toString()));

    res.json({ courts: availableCourts });
  } catch (err) {
    next(err);
  }
}
```

---

## Installation

### 1. Clone the repository

### 2. Navigate to the project directory

### 3. Install dependencies

**Backend**

```bash
cd backend
npm install
```

**Frontend**

```bash
cd frontend
npm install
```

### 4. Set up environment variables


### 5. Start the development servers

**Backend**

```bash
npm run dev
```

**Frontend**

```bash
npm start
```

---

## How to Use

### 1. Sign Up

Create an account based on your role (student, staff, vendor, admin).

### 2. Log In

Access your dashboard with your credentials.

### 3. Explore Features

**Students**

- Browse loyalty programs  
- Vote in polls  
- Register for events  

**Vendors**

- Apply for loyalty programs  
- Upload verification documents  
- Manage event participation  

**Admins**

- Manage courts  
- Approve vendor applications  
- Create and manage events  
