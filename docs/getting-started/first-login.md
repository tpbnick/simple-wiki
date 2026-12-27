# First login

<div class="screenshot">

![Sign-in page](../assets/screenshots/login.png)

_The sign-in form at `/login`._

</div>

On first startup with an empty database, Simple-Wiki automatically creates an initial `admin` account.

## Initial credentials

**Generated password (default):** If `ADMIN_PASSWORD` is not configured, the server generates a one-time password and writes it to standard output once:

```text
[auth] Created initial admin user.
[auth]   Username: admin
[auth]   One-time password: <random-password>
```

Retrieve this value from the container or server startup logs.

**Configured password:** Set `ADMIN_PASSWORD` (minimum 8 characters) in your environment configuration prior to the first startup to define the initial password explicitly.

::: warning Applies only to initial bootstrap
Changing `ADMIN_PASSWORD` after the `admin` user has been created has no effect. To reset an existing password, use the password reset CLI script documented in [User management](../admin/users.md#resetting-a-password).
:::

## Completing first sign-in

1. Open `/login` or click **Sign in** in the header.
2. Enter username `admin` and the initial password.
3. On the **Set your password** screen, enter and confirm a new password (minimum 8 characters).

All newly created accounts are required to change their password on first sign-in.

## Creating additional users

Administrators can add accounts under **Admin → Users**. Each new account receives a one-time password displayed once upon creation. See [User management](../admin/users.md).
