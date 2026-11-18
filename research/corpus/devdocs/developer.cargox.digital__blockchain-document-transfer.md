# URL: https://developer.cargox.digital/blockchain-document-transfer
# TITLE: Blockchain document transfer | CargoX Platform developer documentation
# DESC: This section describes our blockchain document transfer API, which can be used to include banks and other institutions into the import/export process involving eBLs on the CargoX platform.
# STATUS: 200

On this page

This section describes our **blockchain document transfer** API, which can be used to include banks and other institutions into the import/export process involving eBLs on the CargoX platform.

## Open API schema​

We offer a concise set of APIs in order to achieve this. The following sections provide examples on how to use them. For detailed definitions, please consult our [Open API schema documentation](https://cargox.digital/api/bdt/docs).

## Authentication​

CargoX supports different integration models with this API, depending on the integrator's deployment configuration.

CargoX provides integrators with OAuth credentials. If an integrator acts as an interface between their clients and CargoX (for example, via a centralized system), no additional steps are required—they may **skip this section**.

However, if the integrator has an on-premise deployment model, the client registration flow on the CargoX platform requires a few additional steps.

First, CargoX issues an invitation code for the integrator, which they can use to register their clients.

With the invitation code, the integrator's client should create an admin account to obtain credentials. To do so, make a POST request to the following endpoint: `api/bdt/administrator-accounts/`, with the invitation code provided in the request body. The example payload looks like this:
    
    
    {  
      "name": "Test Company",  
      "identifier": "id123456789",  
      "invitation_code": "test_code_1234",  
      "company_url": "https://example.com/",  
      "allowed_ip_ranges": []  
    }  
    

**Note:** Alternatively, the integrator can register this admin account for their client using their own credentials. This can be done by making the same POST request without providing an invitation code.

**Important:** The response will contain a client ID and client secret, which cannot be recovered and should be stored securely.

After this, the client with newly issued authentication credentials will be able to proceed with registration.

Below is a simplified diagram that visualizes this flow: ![Simplified flow](/assets/images/bdt_onboarding_simplified-b484432e11718e7dfccd5a60f4bcb707.png)

## Onboarding companies​

In order for a company (or some other entity) to receive documents via the CargoX platform, they need to register an inbox within the CargoX smart contracts ecosystem, which is used to receive and transfer eBLs securely and reliably while maintaining an unbroken and publicly verifiable chain of custody for said documents. Using the blockchain document transfer API this can be done via the `/api/bdt/companies/` POST endpoint.

Here is an example payload:
    
    
    {  
      "identifier": "76469061-a540-4970-8b2e-7aaefb62fde6", // The external identifier which will be used to refer to this company via other endpoints  
      "name": "Example Bank A",  
      "address": "Example address 1",  
      "admin_user_eth_address": "0x7FBe8cF5Aefdf4c75B9b2b36fAccffEbBFaaA23B",  
      "general_tnc_accepted": true,  
      "special_tnc_accepted": true,  
      "privacy_policy_accepted": true,  
      "use_system_user": true,  
      "use_auto_sign": true  
    }  
    

**Important** : the `admin_user_eth_address` field is the address derived from the public cryptographic key for the given user. The private key remains in the callers custody and it is vitally important that it is not lost, since it is used for signing blockchain transaction hashes when working with the CargoX platform.

The flags `general_tnc_accepted`, `special_tnc_accepted`, and `privacy_policy_accepted` refer to the CargoX terms and conditions and privacy policy. These need to be agreed to by the user and can be found here:

  * [General terms and conditions](https://cargox.io/terms-and-conditions/)
  * [Special terms and conditions](https://cargox.digital/terms-and-conditions/)
  * [Privacy policy](https://cargox.io/privacy-policy/)

The API will return a `transaction_id` since we need to register a new inbox on our blockchain contract and this is not an instantaneous operation. This is an "internal" blockchain transaction in our system, so the caller does not need to sign any payload.

The state of the transaction can be polled (cf. Transaction management) OR signaled via a webhook call from our side (cf. Webhooks), depending on the setup.

## Case​

In this section we will define the main entities (and their relationships) involved in an import/export process using our blockchain document transfer APIs.

First, a **case** is a generated reference through which a number of envelopes and documents is grouped throughout an import/export process. A `case_id` is created automatically on our side when an eBL is sent to one of the integrated banks on the CargoX platform. The integrator is notified about such deliveries via webhook (cf. Webhooks). A list of cases can be retrieved by calling the `/api/bdt/cases/` GET endpoint.

When fetching details about envelopes and documents, the `case_id` is required.

Next, an **envelope** is used to execute transfers and eBL actions or send text-only messages within the specific case. Envelopes can be created and sent via the `/api/bdt/cases/{case_id}/envelopes` POST endpoint. Some examples of operations that can be done by creating envelopes:

  * Transfer possession of an eBL or some other eBL action
  * Send text-only message
  * Send a list of documents

Here is an example payload of creating an envelope that transfers an eBL from "Example Bank" to "Example Importer" together with another document and a text message:
    
    
    {  
      "case_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
      "actor": {  
        "partyName": "Example Bank",  
        "eblPlatform": "CARX",  
        "identifyingCodes": [  
          {  
            "codeListProvider": "CARX",  
            "partyCode": "76469061-a540-4970-8b2e-7aaefb62fde6" // The company identifier provided when onboarding the company  
          }  
        ]  
      },  
      "recipient": {  
        "partyName": "Example Importer",  
        "eblPlatform": "CARX",  
        "identifyingCodes": [  
          {  
            "codeListProvider": "CARX",  
            "partyCode": "a3eef208-bfbf-4709-add2-d110853eac32"  
          }  
        ]  
      },  
      "ebl_transaction": {  
        "ebl_document_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
        "action": "TRANSFER"  
      },  
      "documents": ["3fa85f64-5717-4562-b3fc-2c963f66afa6"], // Attached documents  
      "message": "An example text message"  
    }  
    

Here `case_id` specifies which case should this envelope be associated with. Next, `actor` is the entity that is "sending" the envelope, `recipient` is the entity on the receiving side of the envelope. For certain situations the `recipient` can be `null` (e.g., for eBL actions that do not change possession).

The `ebl_transaction` field is optional and is used to execute actions on eBL documents.

Each envelope can also contain documents as attachments, as can be seen from the `documents` field in the payload above. Uploading documents is decoupled from creating the envelope. For uploading documents to a case we provide the `/api/bdt/cases/{case_id}/documents` POST endpoint. After a successful upload the endpoints returns a 201 status with a payload:
    
    
    {  
      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
      "file_size": 1000,  
      "file_content_type": "...",  
      "filename": "example_documentation_file.pdf"  
    }  
    

The returned `id` can be then be used to refer to this document when "attaching" it to an envelope by providing it in the `documents` list when calling the `/api/bdt/cases/{case_id}/envelopes` POST endpoint. The same `id` can also be used when downloading documents via the `/api/bdt/cases/{case_id}/documents/{document_id}` GET endpoint.

### Retrieving details​

Fetching envelopes:

  * List all envelopes associated with a case: `/api/bdt/cases/{case_id}/envelopes`
  * Retrieve a single envelope associated with a case: `/api/bdt/cases/{case_id}/envelopes/{envelope_id}`

Fetching documents:

  * Download a single document: `/api/bdt/cases/{case_id}/documents/{document_id}`
  * List all documents associated with a case: `/api/bdt/cases/{case_id}/documents`

## eBL actions​

As mentioned in the previous section, actions on eBLs are also triggered via the envelope POST endpoint. We support the following actions:

  * `TRANSFER`,
  * `SURRENDER_FOR_DELIVERY`,
  * `SURRENDER_FOR_AMENDMENT`.
  * `ENDORSE`,
  * `SEND_AS_A_COPY`

Not yet supported:

  * `SIGN`,

To trigger the wanted eBL action, specify it together with the `ebl_document_id` as part of the envelope creation payload. For example:
    
    
      "ebl_transaction": {  
        "ebl_document_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
        "action": "TRANSFER"  
      },  
    

Since eBL actions need to be recorded as blockchain transactions, the API will return a `transaction_id` and a payload to be signed by the caller (cf. Transaction management for details).

To fetch details of a specific eBL, we provide the `/api/bdt/ebls/{ebl_id}/` GET endpoint. The response contains the structured representation of the eBL as well as a reference to the visual representation document:
    
    
    {  
      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
      "transport_document": {  
        // ...  
      },  
      "visual_representation": {  
        "by_carrier": true,  
        "document_id": "a3eef208-bfbf-4709-add2-d110853eac32"  
      }  
    }  
    

To fetch the visual representation document of the eBL use the already described `/api/bdt/cases/{case_id}/documents/{document_id}` GET endpoint.

### Endorse​

An example `ENDORSE` action payload; the `recipient` is the endorsee:
    
    
    {  
      "actor": {  
        "partyName": "Example Bank",  
        "eblPlatform": "CARX",  
        "identifyingCodes": [  
          {  
            "codeListProvider": "CARX",  
            "partyCode": "some-id-1"  
          }  
        ],  
        "taxLegalReferences": null,  
        "representedParty": null  
      },  
      "recipient": {  
        "partyName": "Example Bank 2",  
        "eblPlatform": "CARX",  
        "identifyingCodes": [  
          {  
            "codeListProvider": "CARX",  
            "partyCode": "some-id-2"  
          }  
        ]  
      },  
      "ebl_transaction": {  
        "ebl_document_id": "b7f07efe-8a07-4be0-94a6-8c580000eeb5",  
        "action": "ENDORSE"  
      }  
    }  
    

In this example `Example Bank` is endorsing `Example Bank 2` as consignee on EBL with id `b7f07efe-8a07-4be0-94a6-8c580000eeb5`.

EBLs can also be **blank** endorsed, this removes the consignee party from the EBL. In this case, the payload is even simpler, we only need to set the `recipient` field as `null`. This is the only situation where the recipient can be empty:
    
    
    {  
      "actor": {  
        "partyName": "Example Bank",  
        "eblPlatform": "CARX",  
        "identifyingCodes": [  
          {  
            "codeListProvider": "CARX",  
            "partyCode": "some-id-1"  
          }  
        ],  
        "taxLegalReferences": null,  
        "representedParty": null  
      },  
      "recipient": null,  
      "ebl_transaction": {  
        "ebl_document_id": "b7f07efe-8a07-4be0-94a6-8c580000eeb5",  
        "action": "ENDORSE"  
      }  
    }  
    

## Webhooks​

CargoX will notify the integrator via a webhook call when an envelope is delivered to one of their registered companies. Proposed payload:
    
    
    {  
      "event": "envelope_received",  
      "data": {  
        "company_id": "fb5c35b8-6a23-4fbc-83a6-e2e8fe5f5369",  
        "case_id": "76469061-a540-4970-8b2e-7aaefb62fde6",  
        "enveloped_id": "a3eef208-bfbf-4709-add2-d110853eac32"  
      }  
    }  
    

Details can then be fetched via appropriate case endpoints.

CargoX will also notify the integrator via a webhook call when a blockchain transaction is successfully processed or failed, for example:
    
    
    {  
      "event": "blockchain_finished",  
      "data": {  
        "company_id": "fb5c35b8-6a23-4fbc-83a6-e2e8fe5f5369",  
        "transaction_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
        "transaction_hash": "...",  
        "status": "SUCCESSFUL"  
      }  
    }  
    

## Transaction management​

Blockchain transactions are not instanteneous, so CargoX provides endpoints and webhooks for determining the current state of transactions. Examples of operations that involve blockchain transactions: adding a new company, adding or deleting a user, creating an envelope with an eBL action. In such cases the CargoX endpoints will return a 201 (i.e., `CREATED`) status together with a `transaction_id`, which can be used to reference that particular operation in other endpoints. If the operation does not require a blockchain transaction (e.g., text-only envelope), the endpoint will return a status 200 (i.e., `OK`) and the operation can be deemed successfully done.

In addition, the backend may provide `event_id` and `transaction_hash` pairs for the caller to sign with their private key. In this case, the caller provides the signed payload via the `/api/bdt/transactions/{transaction_id}/process` POST endpoint. Example payload:
    
    
    {  
      "signatures": [  
        {  
          "event_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
          "signature": "..."  
        }  
      ]  
    }  
    

The state of the transaction is then communicated via webhook, as described in the Webhooks section. However, the current status of a transaction can also be determined by calling the `/api/bdt/transactions/{transaction_id}/` GET endpoint with the provided `transaction_id`. The payload is similar to the webhook case:
    
    
    {  
      "transaction_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",  
      "transaction_hash": "...",  
      "status": "PENDING"  
    }  
    

## Flow​

An illustration of a bank presentation flow. However, this is just one of the possible supported scenarios.

![Bank presentation flow](/assets/images/bank_presentation_flow-c855539dfdf7e40b8bd785a934dfa053.png)

  * Open API schema
  * Authentication
  * Onboarding companies
  * Case
    * Retrieving details
  * eBL actions
    * Endorse
  * Webhooks
  * Transaction management
  * Flow

