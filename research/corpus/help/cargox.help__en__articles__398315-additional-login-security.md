# URL: https://cargox.help/en/articles/398315-additional-login-security
# TITLE: Additional login security | CargoX Help Center
# DESC: 
# STATUS: 200

# Additional login security

September 19, 2025

Table of contents

## Info

These features are only available with Standard plan subscriptions. Visit the [Subscriptions](https://cargox.digital/account/general/subscriptions) menu to manage your plan.

By default, all companies have _No additional security required_ as the predefined option. Companies with a [Standard subscription](https://intercom-help.eu/cargox/en/articles/398308) can choose either to _Restrict login to approved domains only_(**Approved domains**) or to _Integrate with a third-party workspace for login_(**Third-party login**), but not both simultaneously. Read on to learn more about both options.

# Approved domains

Approved email domains let administrators control which email domains can be used for creating user accounts in their company. This security feature ensures that only users with email addresses from trusted domains can join the company workspace. When no domains are specified, the system allows all email domains.

**Step-by-step guide to configure approved domains:**

* * *

1\. Access settings

Navigate to the **gear icon (⚙) | Company Security | Additional login security** and select the **Restrict login to approved domains only** option.

__

[IMG: e11.jpg]

* * *

## 2\. Add domain

Enter the domain name in the field.

__

[IMG: b11.jpg]

## Tip

You can enter either full domain names like "example.com" or specific subdomains like "sub.example.com".

## Note

When configuring approved domains, the system will display warnings for any existing users with email addresses from non-approved domains. These users will be marked with a warning indicator in the system, allowing administrators to review and manage such cases as needed.

* * *

## 3\. Save

Press **Enter** on your keyboard to save your changes.

__

[IMG: c11.jpg]

## Success

After configuration, only users with email addresses from approved domains can access the platform. The system automatically records all approved domain changes in the [Platform users audit log](https://intercom-help.eu/cargox/en/articles/398294). To prevent accidental lockouts, company administrators can always log in and manage domain settings regardless of their email domain.

## Info

When inviting new users to your company workspace, the system automatically checks if the invited user's email domain is on the approved list. If the domain is not approved, the invitation will be blocked, and the inviter will receive a notification explaining why the invitation cannot be processed.

**Step-by-step guide to remove an approved domain:**

* * *

## 1\. Access settings

Navigate to the **gear icon (⚙) | Company Security | Additional login security**.

__

[IMG: d11.jpg]

* * *

## 2\. Delete the domain from the list

In the field where you enter domains, to remove an already added domain, click the cross (✖) button next to it.

__

[IMG: d111.jpg]

## Success

The previously approved domain has been removed. When no domains are specified, accounts can be created with email addresses from any domain, and users can log in from any email address.

#### 

* * *

# Third-party login

CargoX provides secure sign-in options through Microsoft and Google, allowing users to access the platform with their existing enterprise credentials for a seamless authentication experience.  
​  
The system uses OAuth 2.0 protocol for authentication, ensuring secure token handling and user verification. Your enterprise credentials are never stored on CargoX servers.  
​  
​**Step-by-step guide to connect the third-party login:**

* * *

## 1\. Access settings

Navigate to the **gear icon (⚙) | Company Security | Additional login security** and select the**Integrate with third-party workspace for login** option.

__

[IMG: f11.jpg]

* * *

## 2\. Select provider

Select either **Login with Google** or **Login with Microsoft** to connect and click on the **Enable third-party login** button.

__

[IMG: g11.jpg]

## Note

You can only connect one workspace at a time—either Google or Microsoft.

* * *

## 3\. Authenticate

Follow the authentication process to link your enterprise workspace.

## Success

Third-party login has been successfully activated. The system automatically records all third-party login configuration changes in the [Platform users audit log](https://intercom-help.eu/cargox/en/articles/398294).

A CargoX account is required before using third-party login. When new users join, they will receive an activation email and must accept CargoX's Terms & Conditions. Company administrators have the flexibility to disable third-party login at any time.

## Warning

When third-party login is enabled, it becomes the required login method for all users in your company.

**Step-by-step guide to logging in with third-party authentication:**

* * *

## 1\. Email sign-in

Enter your email address on the [CargoX login page](https://cargox.digital/).

## Info

The system automatically detects if your company uses Microsoft 365 or Google authentication.

* * *

## 2\. Authentication

You will be redirected to your company's authentication provider. Once verified, you will automatically return to the CargoX platform and be logged in.

## Help

If you encounter any issues with third-party login, please contact your company administrator or CargoX support at [[email protected]](/cdn-cgi/l/email-protection#99eaece9e9f6ebedd9faf8ebfef6e1b7f0f6) for assistance.

#### 

Did this answer your question?

Disappointed Reaction😞Neutral Reaction😐Smiley Reaction😃

Table of contents
