# 🚢 SM Momsy - Maritime Order Management System

[![Work in Progress](https://img.shields.io/badge/Status-Work%20in%20Progress-yellow)](https://github.com/nazha1986/sm-momsy)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## 📖 Overview

**SM Momsy** (Ship & Maritime Order Management System) is an enterprise application designed for companies using maritime shipping services. The system enables container tracking through integration with major carriers, automated notifications, and comprehensive operational management.

> ⚠️ **Project Status**: This project is under development. Some features are complete while others are still being implemented and refined.



## ✨ Key Features

### ✅ Implemented Features

#### 🔐 Authentication & Security
- Secure login with JWT authentication
- Password recovery via OTP (5-minute validity)
- Account lockout after 3 failed attempts
- Password reset functionality (both user-initiated and admin-controlled)
- Email notifications for password changes  

![Login](docs/images/11_login.gif)
#### 👥 User Management
- Create, edit, and delete users (Admin only)
- Role-based access control (ADMIN, OPERATOR, VIEWER)
- Granular permission system
- Multi-location supported (default are Italy, UAE, Belgium)
- Three view modes:
  - **Table View**: Classic table layout (default)
  - **Card View**: User cards display
  - **Group View**: Users grouped by location/office  

![Users](docs/images/8_users.png)

#### 📋 Audit Logging
- Complete activity tracking
- Criticality classification (LOW, MEDIUM, HIGH, CRITICAL)
- Advanced filters (user, action, date range)
- Read-only access (Admin only)
- No deletion capability for compliance  

![Audit](docs/images/10_audit.gif)


#### 👤 User Profile
- Profile image customization
- Password change functionality
- Permission viewing
- Activity history  

![Reset Password](docs/images/15_reset_password.gif)

#### 🚢 Container Tracking (Core Feature - Implemented In part)

**Container tracking with:**
- Multi-carrier support (Maersk, MSC, Hapag-Lloyd)
- Equipment Reference ID tracking
- Origin and destination port selection
- Automatic position calculation
- Progress percentage tracking
- Event timeline visualization  

![Tracking Details](docs/images/14_order_tracking_details.gif)


**Intelligent Alert System:**
- 📍 Container arriving within 7 days
- ⏰ ETA changes (delays or advances)
- 🚫 Container stuck at port
- 🎯 Customs issues detected
- 📥 Container Events Updates  

<!-- ![Arriving Soon](docs/images/1_arriving_soon_mail.png)
![Container Delivered](docs/images/5_container_delivered_mail.png) -->
<img src="docs/images/1_arriving_soon_mail.png" width="52%" /> 

**Multi-Channel Notifications:**
- ✅ Email (fully implemented)
- 🚧 SMS (To be implemented)
- 🚧 WhatsApp (To be implemented)
- ✅ In-app notifications (WebSocket, in part Implemented)

**Carrier Integration:**
- ✅ Maersk Line (OpenAPI-generated client)
- ✅ MSC (OpenAPI-generated client)
- ✅ Hapag-Lloyd (OpenAPI-generated client)

> **Note**: Carrier APIs require business registration. A mock server is provided for testing without real API access.



### 📱 Progressive Web App (PWA)

The long-term vision for this project is to transform it into a full **Progressive Web App (PWA)**. I have conducted some initial experiments with the mobile interfaces and layouts to ensure the design is ready for a native-like experience.

> **Current Status**: This feature is in the **experimental/conceptual stage**. While the UI is being designed with a mobile-first approach, the full PWA implementation (service workers, offline manifests, etc.) is still on the roadmap and yet to be developed.

**Design Goals:**

* 📲 **Mobile-First UI**: Experimental layouts optimized for small screens.
* ⚡ **App-like Feel**: Bottom navigation and card-based components.
* 🛠️ **Future Implementation**: Plans for offline support and home-screen installation.

![Mobile View](docs/images/3_mobile_view.png)
![Mobile View 2](docs/images/4_mobile_view.png)



### 📋 Planned Features (Not Implemented)
- **Orders Management**: Complete customer order workflow
- **Container Tracking**: to be completed and tested with production data
- **Clients Module**: Customer database and management
- **Products Catalog**: Product inventory and catalogs
- **Billing System**: Invoice generation and management
- **Analytics Dashboard**: Statistics and charts
- **Document Management**: Certificate and bill of lading handling



## 🏗️ Architecture

The system is built with Spring Boot (backend), Angular 19 (frontend), and includes a Node.js mock server for testing carrier API integrations. Infrastructure components (PostgreSQL, Redis) are deployed on Kubernetes via Rancher Desktop.

📖 **[View full architecture details →](./docs/architecture.md)**


## 🚀 Getting Started

Ready to run SM Momsy locally? Follow our comprehensive setup guide that covers everything from infrastructure deployment to running the application.

📖 **[View Complete Setup Guide →](./docs/setup.md)**

The setup guide includes:
- **Prerequisites**: Required software and tools
- **Infrastructure Setup**: PostgreSQL and Redis on Kubernetes
- **Backend Setup**: Spring Boot application and carrier clients
- **Frontend Setup**: Angular application and API client generation
- **Mock Server**: Testing without real carrier API credentials
- **Verification**: Ensuring everything works correctly

### Quick Start

```bash
# 1. Deploy infrastructure (PostgreSQL & Redis)
cd infrastructure && task deploy

# 2. Start backend
cd sm-momsy-backend && ./gradlew bootRun

# 3. Start frontend
cd sm-momsy-frontend && npm install && npm start

# Access the application at http://localhost:4200
```


## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.



## 📞 Contact

For questions, issues, or suggestions:
- 📧 Email: [ahmad.nazha@libero.it]
- 🐛 Issues: [GitHub Issues](https://github.com/nazha1986/sm-momsy/issues)

