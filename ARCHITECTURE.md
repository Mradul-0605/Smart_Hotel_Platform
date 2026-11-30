# System Architecture

## 1. Architecture Overview

The Smart Hotel Management & Automation System uses a modular backend architecture built with Node.js and Express.js.

The backend acts as the central layer connecting client applications, PostgreSQL, Redis and external automation providers.

## 2. Application Layers

### Client Layer
- Admin Application
- Guest Application
- ESP-based device interfaces

### Backend Layer
- REST API routing
- Authentication and authorization
- Request validation
- Controllers and business logic
- Device and provider management
- Notification management

### Data Layer
- PostgreSQL database
- Sequelize ORM
- Redis for OTP storage and session management

### Integration Layer
- SL-BUS provider
- Home Assistant provider
- Atomberg provider
- MQTT messaging
- Socket.IO communication

## 3. Provider Adapter Architecture

The backend uses a provider-based adapter design.

A common adapter interface provides methods for:

- Provider initialization
- Device discovery
- Device control
- Device state retrieval
- Provider health checks

Each automation provider implements its own communication logic.

The Provider Manager coordinates provider initialization, adapter selection, reconnection and device operations.

## 4. Guest Access Flow

1. Guest requests an OTP using their phone number.
2. Backend generates and verifies the OTP.
3. Guest receives an authentication token.
4. Backend checks whether the guest has an active stay.
5. The assigned room and its available devices are retrieved.
6. Guest requests are authorized against the active stay and room assignment.
7. Authorized device-control requests are processed through the relevant provider.

## 5. Device Control Flow

1. Admin or guest sends a device-control request.
2. Backend authenticates and validates the request.
3. Permission middleware verifies access.
4. The device and its associated provider are identified.
5. The provider adapter executes the command.
6. Device state is updated and synchronized.
7. Real-time updates are communicated where applicable.

## 6. Real-Time Communication

### MQTT
Used for SL-BUS-related device messaging and real-time updates.

### Socket.IO
Used for application-level real-time communication, including:

- Device state updates
- Master-control completion
- Experience execution
- Notifications
- Guest check-in and check-out events
- Overdue checkout alerts

## 7. Background Processing

Scheduled jobs handle:

| Task | Frequency |
|---|---|
| Provider health check | Every 5 minutes |
| Device state synchronization | Every hour |
| Overdue checkout notifications | Every 5 minutes |
| Notification cleanup | Daily at midnight |

## 8. Security Architecture

The backend incorporates:

- JWT authentication
- Guest and admin authentication middleware
- Active-stay verification
- Room and device access validation
- Joi request validation
- Rate limiting
- AES-256-GCM encryption utilities
- Administrative audit logging

## 9. Design Considerations

- Modular separation of application responsibilities.
- Provider abstraction for multiple automation systems.
- Centralized backend control over device operations.
- Database-driven hotel and guest management.
- Access control based on active guest stays.
- Real-time communication and background monitoring.