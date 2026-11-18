# URL: https://developer.cargox.digital/postman-guide/adding-files-and-sending
# TITLE: Create Envelopes and Send Them | CargoX Platform developer documentation
# DESC: Now we have created and confirm contact between test companies we can continue with creating envelopes with documents we want to send.
# STATUS: 200

On this page

Now we have created and confirm contact between test companies we can continue with creating envelopes with documents we want to send.

## Egypt ACI envelope​

If you want to read more info about egypt-aci, please go to: <https://cargox.help/hc/en-us/categories/7534146819473-Egypt-ACI>.

Now we will create Egypt ACI envelope. Just click on `ACI Egypt Envelope -> Create ACI Egypt Envelope`.

note

Postman collection doesn't ship with data included. Please add a pdf document. Make sure that it is named `doc1.pdf`. Alternatively, you can change the payload in `documents_metadata` to match the document's filename.

tip

For testing purpose, we use test ACID numbers - already inserted in Postman collection variables. If this is missing or does not work, please contact CargoX support.

![Create ACI Egypt envelope](/assets/images/aci_env1-2edf9fed23e06606d9c83f05c27ab863.png)

tip

Since we want to send blockchain supported document, we need to have some credits in our company, else we get an 407 - Unknown status with body:
    
    
    {  
      "status": "Not enough credits."  
    }  
    

If you are working in sandbox environment please contact CargoX support, to top up you test company with some credits.

After we click send, we can immediately see on web app that envelope has been created. Click on the `Drafts` tab and open envelope. As we can see, recipient is `MTS-NAFEZA`. We can also try and `Transfer` this new envelope.

![ACI envelope draft](/assets/images/envelope2-415271700192dfbeb78044aed8eeb3c6.png)

Next we sign relayed transaction hash we got from previous call with `user1 private key`. We will use docker image we installed in [getting ready](/postman-guide/getting-started#install-web3-local-signing-service). Everything is set up, we just need to click `send button`. All the data will be automatically retrieved and saved to collection variables!

![Sign ACI envelope](/assets/images/aci_env2-5c5efd5b7fad9ed6d9866d6d5f64f546.png)

The only thing left to do is to actually send the envelope. We head to `ACI Egypt Envelope -> Send Envelope`.

![Send ACI envelope](/assets/images/aci_env3-661c59d5491bed56951f8812287af57b.png)

As we can see in our web app, the envelope was delivered to Nafeza.

![ACI envelope delivered](/assets/images/aci_env4-37b6221a085dd8bf2d8562d62f38a5e7.png)

## Blockchain envelope​

Adding and sending blockchain envelope is similar to ACI envelope. The only difference is that we do not have to insert ACI number, but we have to add recipient. In postman example everything is already set up, the only thing to add is some pdf document.

Just click on `Blockchain Envelope -> Create Blockchain Envelope`. The only thing we have to add is some pdf document.

![Create blockchain envelope](/assets/images/blockchian_env-96e31b63e794797d15d871f195815ef4.png)

tip

Since we want to send blockchain supported document, we need to have some credits in our company, else we get an 407 - Unknown status with body:
    
    
    {  
      "status": "Not enough credits."  
    }  
    

If you are working in sandbox environment please contact CargoX support, to top up you test company with some credits.

After we click send, we can immediately see on web app that envelope has been created. We continue to click on `Sign Document Hash` and `Send Envelope` just as we did with the ACI envelope before.

Once we are done with those two steps, we can see in our web app the envelope was delivered to our contact test company 2.

![Blockchain envelope delivered](/assets/images/blockchian_env2-a0052616d463201c81d35313e0068fbf.png)

## Standard Envelope​

Next we will create a Standard envelope. Just click on `Standard Envelope -> Create Standard Envelope`. Again, the only thing we have to add is a pdf document.

![Create standard envelope](/assets/images/standard_env-b3779368b1da0ab8571df71d48602c4a.png)

tip

Standard envelope can be send with or without the blockchain support. Difference is in the document type. Some have transfer of ownership, some partial and some none (you can find that info in the Postman collection under `Setup -> Collections list`). When we create envelopes through API calls, we set up document type in the `documents_metadata` parameter - just check postman examples! Documents with transfer of ownership will have to be signed remotely (see Standard Envelope with remote signing) but if the integrator wants to sign the envelopes please use Blockchain envelope.

After we click send, we can immediately see on web app that envelope has been created. Click on the `Drafts` tab and open envelope. As we can see, the recipient now is `Comp2` from our `Company and contact creation`. We can also try and `Transfer` this new envelope.

![Standard envelope draft](/assets/images/envelope4-bca5217588ccc2639561f4a2ac0390be.png)

Next, we can transfer the API using the `Issue` endpoint that we've used before.

![Issue standard envelope](/assets/images/standard_env2-ae2da4a74200d46f81e6ad27ef9786a1.png)

## Standard Envelope with remote signing​

We start with the creation of the standard envelope just as before, but this time around we use the `GOO` document type which has a transfer of ownership (`Standard Envelope with Remote Signing -> Create Standard Envelope`). However, if we wanted to call the `Issue` endpoint from the previous section again we would receive a following error.

![Standard envelope remote signing error](/assets/images/std_env_rmt_sign-31255274ad4b674a496cded6cf576917.png)

This means the document will have to be signed. Let's assume that we are not in possession of the users' private key (unlike in examples for Blockchain envelope and Egypt ACI envelope). That means our managed user will have to sign the documents themselves. First we start by requesting the remote signing access using the user's ID. We can also provide the redirect URL where users will be redirected after signing on the web app.

note

GUI app for user signing is not part of this Postman collection. Talk to your CargoX representative if you suspect you might need an app for the integration of remote signing.

![Request remote signing access](/assets/images/std_env_rmt_sign2-04d878d5d54355af800f4a7bf5f1eef2.png)

We will ignore the `remote_signing_path` for now, but `remote_signing_access_token` will be used as an authentication for the next two actions (these are not performed by the integrator but rather by the user). Firstly the user generates document hashes for signing.

![Generate document hashes](/assets/images/std_env_rmt_sign3-97072c2f06219b6809ad50adb4fd5e33.png)

Documents are then signed by the user. You can use tools such as <https://etherscan.io/verifiedSignatures> to sign the documents or we can use our web3_docker_service as we did previously in Egypt ACI envelope (this step is added to the Postman collection). Also similarly to previous blockchain envelopes we need to call the `Issue` endpoint with generated signatures to transfer the envelope.

  * Egypt ACI envelope
  * Blockchain envelope
  * Standard Envelope
  * Standard Envelope with remote signing

