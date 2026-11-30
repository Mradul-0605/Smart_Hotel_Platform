# Smart Hotel Management & Automation System

A centralized hotel management and smart room automation platform that integrates guest management, room operations, and IoT-based device control into a unified system.

The platform provides hotel administrators with tools to manage hotel infrastructure, guests, stays, devices, and automation providers, while enabling guests to interact with smart appliances in their assigned rooms.

## Overview

The system follows a hierarchical hotel structure:

**Hotel → Floors → Rooms → Sections → Devices**

It uses a centralized backend to coordinate hotel operations, manage guest access, communicate with automation providers, and synchronize device states.

The backend is designed around a modular architecture with provider-based integrations, allowing different smart automation systems to operate through a common application interface.

## Key Features

### Hotel & Infrastructure Management
- Hotel configuration and management.
- Floor and room management.
- Room sections and appliance organization.
- Device registration and configuration.

### Guest & Stay Management
- Admin authentication.
- Guest authentication through OTP.
- Guest check-in and check-out.
- Active stay tracking and guest history.
- Room transfers and stay extensions.
- Overdue checkout monitoring.

### Smart Room Automation
- Individual appliance control.
- Room-level master control.
- Device discovery and synchronization.
- Automation experiences and predefined scenes.
- Support for lights, fans, climate devices and curtains, according to provider capabilities.

### Automation Provider Integration
- **SL-BUS:** Gateway communication, DALI node discovery, assignment and device control.
- **Home Assistant:** REST and WebSocket-based integration.
- **Atomberg:** Smart fan integration.

### Real-Time Communication
- MQTT-based device updates.
- Socket.IO communication.
- Device state synchronization.
- Real-time notifications and automation execution updates.

### Notifications & Monitoring
- Guest requests to reception.
- Housekeeping and maintenance notifications.
- Overdue checkout alerts.
- Provider health monitoring.
- Scheduled device synchronization.
- Administrative audit logging.

## Contributors

This project was collaboratively developed by:

- **Mradul Somani:** [GitHub Profile](https://github.com/Mradul-0605)
- **Aman Kushwaha:** [GitHub Profile](https://github.com/185xak)

Both contributors collaborated on the development and integration of the platform.

---

⭐ If you find this project interesting, consider giving the repository a star!