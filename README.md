# TimeSync

TimeSync is a real-time collaborative time zone conversion and scheduling application. It allows users to convert times between different time zones, view current times in various locations, and find overlapping working hours for team members.

## Features

- **Real-time Time Conversion**: Convert any datetime from one timezone to multiple target timezones
- **Current Time Display**: View the current time in any supported timezone
- **Team Schedule Overlap**: Find available meeting times that work for all team members based on their working hours
- **WebSocket Integration**: Real-time updates and notifications
- **RESTful API**: Comprehensive backend with authentication and error handling

## Architecture

### Server Structure

```
server/
├── src/
│   ├── routes/           # API route handlers
│   ├── services/         # Business logic
│   ├── middleware/       # Express middleware
│   ├── socket/           # Socket.IO event handlers
│   ├── utils/            # Utility functions
│   └── index.js          # Main server entry point
└── package.json
```

### Key Components

1. **Express Server**: Handles HTTP requests and routing
2. **Socket.IO**: Enables real-time communication between client and server
3. **Luxon Library**: Robust date/time manipulation with timezone support
4. **Rate Limiting**: Prevents abuse of the API endpoints
5. **CORS Configuration**: Manages cross-origin resource sharing

### API Endpoints

- `GET /api/health` - Health check endpoint
- `POST /api/auth/login` - User authentication
- `GET /api/users/profile` - Get user profile
- `POST /api/convert` - Convert time between timezones
- `GET /api/shared-times` - Get shared times
- `POST /api/teams` - Manage team operations

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd timesync
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Set up environment variables:
Create a `.env` file in the `server` directory with the following:
```
PORT=3001
CLIENT_URL=http://localhost:5173
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key
```

### Running the Application

Start the development server:
```bash
npm run dev
# or
yarn dev
```

The server will start on `http://localhost:3001` with WebSocket support.

## Technical Details

### Timezone Handling

The application uses Luxon for robust timezone handling. All conversions go through UTC internally to avoid manual offset arithmetic and ensure accuracy.

### Real-time Updates

WebSocket integration allows for real-time updates:
- Team clock synchronization
- Instant time conversion results
- Live notifications

### Error Handling

Comprehensive error handling with middleware that ensures consistent API responses:
- Rate limiting to prevent abuse
- Validation of timezone identifiers
- Proper HTTP status codes and error messages

### Security

- CORS configuration for controlled access
- JWT-based authentication
- Input validation and sanitization

## Development

### Code Structure

The code follows a modular structure with clear separation of concerns:
- Routes handle API endpoints
- Services contain business logic
- Middleware provides cross-cutting concerns
- Socket handlers manage real-time events

### Testing

Unit tests are organized in the `test/` directory. Run tests with:
```bash
npm test
# or
yarn test
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.