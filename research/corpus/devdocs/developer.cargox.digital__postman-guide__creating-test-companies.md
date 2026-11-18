# URL: https://developer.cargox.digital/postman-guide/creating-test-companies
# TITLE: Creating Test Companies | CargoX Platform developer documentation
# DESC: Company creation request were moved to Setup optional APIs folder because companies will usually be created for you in advance. Companies need to be verified and topped with credits before you can start to use them, your contact at CargoX will make sure that you have companies ready to go before you start implementing CargoX in your app.
# STATUS: 200

On this page

note

Company creation request were moved to `Setup optional APIs` folder because companies will usually be created for you in advance. Companies need to be verified and topped with credits before you can start to use them, your contact at CargoX will make sure that you have companies ready to go before you start implementing CargoX in your app.

tip

You can proceed to [Create Envelopes and send them](/postman-guide/adding-files-and-sending) if you don't want to create companies at the moment.

In this Postman collection we start from scratch. So we need some sample companies to work with - this we will do in this section. We will create registration app tokens and use them to connect new companies to our third party system. In production new company would register itself using same app token, so we could manage it with APIs.

Open up CargoX Integration Examples and click on `Create Company 1` request. Everything is already set-up, so click on the Send button. In the body response there will JSON object containing `registration_url` link.

tip

We don't describe specific calls and responses here - it's easy to see them right in Postman. On every request call you can see what call is being made, what headers, body and parameters we send and what response we fetch. Also check `Tests` tab - there we check the response and parse some data from it.

**Open registration link from JSON response in your web browser to continue with manual steps.**

![Create company step 1](/assets/images/create_company_1-1194d51399b1e15afd4a4d42b7f0457c.png)

tip

You can always change the data (like email etc) to your needs. Simply go to collection variables and change it.

When we open web app, we continue to simulate new company registration and some manual steps. We click on `Create Company` button. There are two more steps, just fill in the missing data, set up your password for this company and verify your email.

![Create company step 2](/assets/images/create_company_2-fe2096da801aa62e19dd23f45adbc356.png)

After verifying your/user email we continue to grant permissions page where user grants us access to his CargoX account.

![Create company step 3](/assets/images/create_company_3-af4abd48f1fa27a17494a45fa215aebe.png)

Continue generating Blockchain key = Your personal digital signature. You can create a new blockchain key (most new users) or link an existing blockchain key (only if you already have one, or if you use a hardware wallet device). So in this example we create new blockchain key, store it on our computer and activate it. There are few steps, at the end you should get activate blockchain key screen.

![Create company step 4](/assets/images/create_company_4-65bc1b59e885a194b1fffe937280c7ac.png)

![Create company step 5](/assets/images/create_company_5-39472c2c48f11b6f4f4d77bab93d26bd.png)

After completing this step we are finished with setting up first company. Repeat all steps for second company, since we need two companies for our collection examples.

Important

We will use blockchain key on later examples, so please store it to secure location.

## Decrypt a private key​

When creating new company we downloaded private key in JSON format. Later we will need decrypted private key to sign blockchain transactions. To ease the process of signing the transactions, we created a docker image that exposes few endpoint that decrypts a private key and sign the transaction. The installation process is explained in the [getting ready](/postman-guide/getting-started) section.

After service is running, click on `Comp1 Private Key`, insert `company1` JSON blockchain key and password into `Body -> form-data` and click `Send`. Private key will be saved into collection variables.

![Decrypt private key](/assets/images/decrypt_key1-6184f85b53f489396da6116f71fda650.png)

## Getting and parsing company and user data​

Next we make few GET calls to get our new companies and users, parse retrieved responses and store data into collection variables. All the request are set up in example collection, we will just go through the process to examine what is happening. First, we got to `Company and contact creation->Company list` and click on `Send` button. We get a 200 OK Response and we can see some JSON response.

![Get company data step 1](/assets/images/get_company_data_1_1-899bbeeb4404c29fe8e40a9d33074698.png)

We can also check the `Tests` tab. There we make some basic checks that response is really ok. But we also parse response JSON and store some data we will need in proceeding calls.

![Get company data step 2](/assets/images/get_company_data_1_2-61d0fcbf40dbbba9ab749b6ae246df90.png)

As we can see, we parsed company and user data from `Company and contact creation->Company list` response and save them into postman collection variables for later use.

![Companies data](/assets/images/companies_data-82dfcdf5f5c121c6d3fe6de9f43f0d8d.png)

tip

If you ever get a 403 response saying `{"detail": "Authentication credentials were not provided."}` It means that our access token has expired and we [have to get a new one](/postman-guide/getting-started#oauth-authorization).

## Create and confirm contact between test companies​

![Create contacts step 1](/assets/images/contacts_1-412e0fad7155cc65af3ecf7e40510831.png)

We can see results of creating and confirming contact on a web app.

![Create contacts step 2](/assets/images/contacts_2-39ac065d6b9537596ec243d729bdde35.png)

  * Decrypt a private key
  * Getting and parsing company and user data
  * Create and confirm contact between test companies

