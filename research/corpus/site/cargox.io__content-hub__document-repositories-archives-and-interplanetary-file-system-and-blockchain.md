# URL: https://cargox.io/content-hub/document-repositories-archives-and-interplanetary-file-system-and-blockchain
# TITLE: Document repositories, archives, and the InterPlanetary File System â¦ and blockchain!
# DESC: On the CargoX Platform, trade documents will be transferred through something called blockchain, stored on something called an InterPlanetary File System (IPFS), accessible in a digital document repos...
# STATUS: 200

![Document repositories, archives, and the InterPlanetary File System â¦ and blockchain!](https://www.datocms-assets.com/91419/1680453039-interplanetary-file-system-by-simon-rucigaj-web.jpg?ar64=MTk6MTA&auto=compress&crop=focalpoint&fit=crop&w=1312)

**Simon RuÄigaj** ,  
digitalization advisor and communications manager

Â 

Companies in shipping have been desperately holding on to the paper bill of lading for hundreds of years. Over time it became the holy document that nobody wanted to let go of. But now CargoX has created a solution that empowers them to forget that piece of paper and start working digitally. What a sharp turn!

To make things even more interesting, their documents will be transferred through something called **blockchain** , stored on something called an **InterPlanetary File System (IPFS)** , accessible in a **digital document repository** , which also can be seen as a central**digital archive**. All this at almost the speed of light.

One might just ask - are we sending documents to another planet?!

So, what does it all mean and what are these things called:

  * InterPlanetary File System (IPFS)

  * Digital repository

  * Digital archive

Let us start right away by clarifying first how the CargoX Platform for Blockchain Document Transfer (BDT) handles documents.

## Creation and storage of time-stamped documents, electronic Bills of Lading, Letters of Credit, and other original trade documents

Once your **original trade documents** are created by you or your business partner, they are uploaded onto the CargoX Platform for Blockchain Document Transfer (BDT). This can be done through the simple graphic user interface, or through an API function that connects the CargoX Platform to your business software, as is the standard approach in a large corporation.

Once the original documents are created in the computer of the author (either as a PDF, or any other format), they are uploaded and stored in the InterPlanetary File System, which is encrypted, and also decentralized (which means it is not just stored in a single location that can suddenly fail). Each document is referenced with a hash number irreversibly extracted from the document contents - and it is mathematically impossible to determine the contents from the hash. An original document is considered âvalidâ once it is stored in the decentralized storage subsystem and signed by an issuer - before that it is just considered to be a draft document, similar to drafts on your computer or in your normal email inbox.Â 

In everyday use, all this technology assures that all documents sent through the CargoX Platform are protected from tampering with a special**cryptographic code** , and saved to the InterPlanetary File System. The cryptographic code (hash) is registered with the blockchain - a publicly accessible digital ledger that is unbreakable and highly secure - and it always carries the correct information about the trade document originality code and the document owner.Â 

With the cryptographic token the document's exact contents are tied to a specific user, and the user owns the document for as long as they want. The blockchain public ledger serves as the registry of the documentâs ownership and any consecutive document ownership transfers, with detailed timestamps.

## Document transfer = title transfer

The user can **transfer the document** to another user - your business partner, for example - and the transfer is again **registered with the blockchain** in an instant and **validated by the global public network of the blockchain nodes** \- computer systems that confirm transactions without knowing their exact content.Â 

During all this time, the document file stays saved in the InterPlanetary File System, meaning that the document itself does not move anywhere when it is transferred. Only the credentials of ownership change, and only if so desired by the owner and registered in a valid blockchain transaction.Â 

All this time the document is secured with cryptographic methods from any unauthorized eyes (except the parties as defined in the transfer workflow), and the owner can transfer ownership of the document to the next person at any time.

## Repository vs. archive

As we started our explanations here both with basic premises and with differentiating terms such as data repository and archive, let us explain some of the background on that.

In the world of data or document management, the two terms ârepositoryâ and âarchiveâ are often used as synonymous terms, and sometimes library, collection, or similar terms are used as well. This is practical, as, in the digital world, where operational files and data are often just accessible to the whole company that needs them, the line between an everyday data storage system and an archive is blurred or even becomes nonexistent.Â 

On the other hand, professionals dealing with paper documents are well aware of the limitations of a working data repository (their desk, office, storage capacities in the office), and archives, which might be remote units, where storage space is cheaper and where they can store documents that are not accessed on a regular basis, but that still nonetheless need to be retrieved from time to time.

Just to add another level of intrigue, various countries all have their own specific legal requirements for a repository to be called an âarchiveâ. But it can be generally said that its main properties are to ensure long-term preservation, data integrity, data security and data traceability - all of which are naturally provided within the CargoX Platform for Blockchain Document Transfer (BDT) as well.Â 

## CargoX Platform digital archive functionality

Within the CargoX Platform there is no special âarchiveâ module, as per definition of standard digital archives.Â 

But, the platform does offer an **Archive Folder** , where all documents are deposited that have already finished their process and have performed their duties - and the owner chose to archive them by clicking the Archive button in the application.Â 

When this action is performed, the document or envelope is shown in the Archive view. This means it is not visible in the operational folders **Inbox** , **Drafts** , or **Sent** anymore, but it is always accessible in the **Archive**.Â 

Please note that this Archive view does not enable any special archiving functionality and that all the documents on the CargoX Platform for Blockchain Document Transfer (BDT) have a **life expectancy of 10 years** (or as defined in any local legislation of the owner of the document), and thereafter they might be removed from the platform.Â 

## Exporting copies of the original document

While the document is owned by only one party at any given point in time, all the parties in a document transfer process - meaning the **shipper** , **exporter** , **importer** , and **release agent** , or other **involved parties** in a workflow - can always export the document in a **printable form**.Â 

This can be used for forwarding to any other party in need of a copy of the original trade document. It needs to be noted that all exported PDF copies of the original document are clearly marked as âCOPYâ.

## A more technical explanation

Data-wise the CargoX ecosystem consists of two parts:

  * the**on-chain data** (public), and

  * the **off-chain** (private) part

## On-chain data

In the CargoX Platform for Blockchain Document Transfer (BDT), on-chain data is used for registering an original document with blockchain and tracking the ownership of a document. This is the part where trust is the most important, as we do not want anyone besides the current owner of the document to have the right to change it (not even CargoX).

## Off-chain data

The off-chain database stores all user data required for mandatory identification and verification of customers including everything required by regulators â like **KYC (Know Your Customer)**. This is also where the pairing of customers and their public keys is securely stored.

From the public blockchain perspective, storing original documents on a decentralized IPFS is also considered off-chain, as all confidential data are encrypted and hidden from the public. Although the principles of IPFS are similar to a blockchain in a sense that it is permanent and immutable, the fact that encrypted documents are only available to parties involved in a document transfer makes them similar to off-chain, but nevertheless guarantees a high level of trust, unobtainable with a private, centralized database.

Whenever we read/write on-chain data, the CargoX Platform smart contracts are used. When accessing off-chain data, the CargoX servers are used (also as a proxy for accessing IPFS).

Provided API functions enable access to off-chain data (serve as a proxy for accessing IPFS), and also offer simplified access to on-chain data, without the need for hosting or accessing a full Ethereum node (although this is possible as well).Â 

## Permanent encrypted decentralized data storage

Storing any large amount of data, such as yearsâ worth of documents, on blockchain opens up several potential security and scalability issues, and can further become prohibitively expensive.Â 

CargoX accordingly uses a two-tiered approach that offers much better flexibility.Â 

The InterPlanetary File System (IPFS) has been identified as theÂ best decentralized storage service for permanent storage of documents. The documents are stored with a highly secure encryption technology, and all non-public metadata is encrypted too. IPFS offers permanent, reliable, and economic data storage appropriate for e-archiving.

The InterPlanetary File System (IPFS) is a protocol designed by [Protocol Labs](https://protocol.ai/work/)Â to create a permanent and decentralized method of storing and sharing files. It is a content-addressable, peer-to-peer hypermedia distribution protocol. Nodes in the IPFS network form a distributed file system. IPFS is an open-source project developed in 2014 by Protocol Labs with help from the open-source community.Â 

* * *

To read more about how the CargoX Platform for Blockchain Document Transfer (BDT) combines the concepts of digital document processing, electronic banking, and email, and what has blockchain got to do with it, we suggest you read the **CargoX Platform for Blockchain Document Transfer (BDT) bluepaper** \- you can [download the PDF document here](https://cargox.io/static/files/CargoX-Bluepaper-September-2021.pdf).Â 

Â 

###  Related content 

[![tokenization trade finance](https://www.datocms-assets.com/91419/1772618000-cargox-tokenization-1.jpg?ar64=Mzoy&auto=compress&crop=focalpoint&fit=crop&w=448)Mar 4 2026Stablecoins, tokenised trade, and why banks cannot afford to sit this one out](/content-hub/stablecoins-tokenised-trade-and-why-banks-cannot-afford-to-sit-this-one-out)

[![digital trade corridor blockchain](https://www.datocms-assets.com/91419/1770196065-dtc-webpost.jpg?ar64=Mzoy&auto=compress&crop=focalpoint&fit=crop&w=448)Feb 4 2026Facilitating truly global digital trade corridors](/content-hub/facilitating-truly-global-digital-trade-corridors)

[![interoperability](https://www.datocms-assets.com/91419/1742892981-website-post-option1.jpg?ar64=Mzoy&auto=compress&crop=focalpoint&fit=crop&w=448)Mar 25 2025How interoperability accelerates ocean logisticsâ digital transformation](/content-hub/how-interoperability-accelerates-ocean-logistics-digital-transformation)
