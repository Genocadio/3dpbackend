# GraphQL API Examples

## User Registration Examples

### 1. Register First User (Automatically becomes ADMIN)

Since this is the first user in the database, they will automatically be assigned the ADMIN role.

```graphql
mutation RegisterFirstUser {
  register(input: {
    name: "John Admin"
    email: "admin@example.com"
    phone: "+1234567890"
    password: "SecurePass123!"
  }) {
    user {
      id
      name
      email
      phone
      role
      isActive
    }
    token
  }
}
```

### 2. Register Normal User (After first user exists)

Normal users must provide organization name and role in organization.

```graphql
mutation RegisterNormalUser {
  register(input: {
    name: "Jane User"
    email: "jane@example.com"
    phone: "+1234567891"
    password: "SecurePass123!"
    organizationName: "Acme Corporation"
    roleInOrganization: "Software Engineer"
  }) {
    user {
      id
      name
      email
      phone
      role
      isActive
      organizationName
      roleInOrganization
    }
    token
  }
}
```

### 3. Register Admin User (By Existing Admin)

Only existing admins can register new admin users. You need to include the JWT token in the Authorization header.

**Headers:**
```
Authorization: Bearer <your_jwt_token_here>
```

**Mutation:**
```graphql
mutation RegisterAdminUser {
  register(input: {
    name: "New Admin"
    email: "newadmin@example.com"
    phone: "+1234567892"
    password: "SecurePass123!"
    role: "ADMIN"
  }) {
    user {
      id
      name
      email
      phone
      role
      isActive
    }
    token
  }
}
```

## Login Example

```graphql
mutation Login {
  login(input: {
    email: "admin@example.com"
    password: "SecurePass123!"
  }) {
    user {
      id
      name
      email
      role
      isActive
    }
    token
  }
}
```

## Query Current User (Me)

**Headers:**
```
Authorization: Bearer <your_jwt_token_here>
```

```graphql
query Me {
  me {
    id
    name
    email
    phone
    role
    isActive
    organizationName
    roleInOrganization
  }
}
```

## Admin Queries (Admin Only)

### Get All Users

**Headers:**
```
Authorization: Bearer <admin_jwt_token_here>
```

```graphql
query GetAllUsers {
  users {
    id
    name
    email
    phone
    role
    isActive
    organizationName
    roleInOrganization
    createdAt
  }
}
```

### Get Single User

**Headers:**
```
Authorization: Bearer <admin_jwt_token_here>
```

```graphql
query GetUser {
  user(id: "user-uuid-here") {
    id
    name
    email
    phone
    role
    isActive
    organizationName
    roleInOrganization
  }
}
```

## Admin Mutations (Admin Only)

### Activate User

**Headers:**
```
Authorization: Bearer <admin_jwt_token_here>
```

```graphql
mutation ActivateUser {
  activateUser(userId: "user-uuid-here") {
    id
    name
    email
    isActive
  }
}
```

### Deactivate User

**Headers:**
```
Authorization: Bearer <admin_jwt_token_here>
```

```graphql
mutation DeactivateUser {
  deactivateUser(userId: "user-uuid-here") {
    id
    name
    email
    isActive
  }
}
```

## Using GraphQL Playground

1. Start your server: `pnpm start:dev`
2. Open browser to: `http://localhost:3000/graphql`
3. Copy any of the mutations/queries above
4. For authenticated requests, add the Authorization header in the "HTTP HEADERS" section at the bottom:

```json
{
  "Authorization": "Bearer your_jwt_token_here"
}
```

## Response Example

```json
{
  "data": {
    "register": {
      "user": {
        "id": "123e4567-e89b-12d3-a456-426614174000",
        "name": "John Admin",
        "email": "admin@example.com",
        "phone": "+1234567890",
        "role": "ADMIN",
        "isActive": true,
        "organizationName": null,
        "roleInOrganization": null
      },
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
}
```

