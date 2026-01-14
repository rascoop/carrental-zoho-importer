# Zoho Books import field reference

This file captures the Zoho Books import field descriptions provided for payments, invoices, and contacts.

## Payments

| Field Name | Description | Field Specification | Allowed Values | Is Mandatory |
| --- | --- | --- | --- | --- |
| Customer Name | Name of the customer to whom you are recording the payment | String (100) |  | No |
| Payment Number | Unique number you assign for this payment | Integer |  | Yes |
| Exchange Rate | If the invoice is created in a currency other than your base currency, you need to specify the exchange rate based on which the invoice amount should be calculated | Decimal |  | No |
| Amount | The total amount received from the contact. If you are recording payment for multiple invoices in a single payment, enter the total amount paid for all the invoices combined | Decimal |  | Yes |
| Bank Charges | Bank charges incurred while receiving the payment | Decimal |  | No |
| Date | Date on which the payment is received | String (Date format) |  | Yes |
| Mode | Mode in which the contact made the payment. Eg. Cash, Check etc., | String (50) |  | No |
| Reference Number | A reference number for the payment (if any) | String (50) |  | No |
| Withholding Tax Amount | Tax amount the customer has deducted (if applicable) | Decimal |  | No |
| Invoice Number | Invoice number for which the payment has to be recorded | String (50) |  | No |
| Invoice Amount | Enter the amount that needs to be recorded against this particular invoice, of the total amount entered in the “Amount” field | Decimal |  | No |
| Description | Description of the payment | String (4000) |  | No |
| Branch Name | Name of the branch with which the payment is associated | String |  | Yes |
| Deposit To | Where the amount to be deposited | String |  | No |

## Invoices

| Field Name | Description | Field Specification | Allowed Values | Is Mandatory |
| --- | --- | --- | --- | --- |
| Customer Name | Name of the customer to whom the invoice is created | String (100) |  | Yes |
| Invoice Number | Unique number you assign for each invoice | String (50) |  | Yes |
| PurchaseOrder | PO number to which the invoice should be associated (if applicable) | String (50) |  | No |
| Invoice Date | Date on which the invoice is created | String (Date format) |  | Yes |
| Due Date | Date before which the customer has to make payment for the invoice | String (Date format) |  | No |
| Expected Payment Date | You can enter if you wish to set an expected payment date for the invoice | String (Date format) |  | No |
| Payment Terms | Number of days after which the invoice needs to turn overdue, if not paid | Integer |  | No |
| Payment Terms Label | Label (name) of the payment term you have associated to this invoice. Eg. Net 15, Net 30 etc., | String |  | No |
| Invoice Status | Current status of the invoice | String | open/draft/overdue/closed/void/pending/approved | No |
| Is Tracked For MOSS | You can specify if the invoice should be tracked for MOSS | Boolean | true/false | No |
| Currency Code | The code of the currency in which the invoice should be created. This will be your customer's currency basically | String |  | No |
| Exchange Rate | If the invoice is created in a currency other than your base currency, you need to specify the exchange rate based on which the invoice amount should be calculated | Decimal |  | No |
| Sales person | Sales person whom you wish to associate with the invoice | String (200) |  | No |
| Is Inclusive Tax | Specify if the tax applied is inclusive | Boolean | true/false | No |
| Item Name | Name of the item | String (200) |  | No |
| SKU | SKU of the item | String (200) |  | No |
| Item Desc | Description of the item | String (2000) |  | No |
| Is Digital Service | Specify if the item is a digital service | Boolean | true/false | No |
| Quantity | Quantity of the item | Decimal |  | No |
| Usage unit | The item will be measured in terms of this unit. Eg: kg, dozen | String (100) |  | No |
| Item Price | Rate of the item | Decimal |  | Yes |
| Item Tax1 | Name of the tax rate you want to associate to the item | String |  | No |
| Item Tax1 Type | Nature of the tax rate you want to associate to the item | String | ItemAmount/ItemAmount + Tax1/Tax Group | No |
| Item Tax1 % | Percentage rate of tax you want to associate to the item | Decimal |  | No |
| Discount | If you are applying an item level (item_level) discount of, say 10%, you can enter 10 in this field | Decimal |  | No |
| Discount Amount | You can specify the discount amount that needs to be applied to the invoice in this field | Decimal |  | No |
| Discount Type | Type or nature of the discount. Can be either item level (item_level) or at invoice level (entity_level). Leave it blank if you don't offer discounts | String | item_level/entity_level | No |
| Is Discount Before Tax | Enter “true” if the discount needs to be applied before tax amount | Boolean | true/false | No |
| Entity Discount Percent | If you are applying, say 5% discount at invoice level (entity_level), you can enter 5 in this field | Decimal |  | No |
| Entity Discount Amount | If you are applying a 100 dollar flat rate discount at invoice level (entity_level), you can enter 100 in this field | Decimal |  | No |
| Shipping Charge | Amount spent on shipping the goods | Decimal |  | No |
| Adjustment | Add any other +ve or -ve charges that need to be applied to adjust the total amount of the transaction Eg. +10 or -10. | Decimal |  | No |
| Adjustment Description | The label you wish to assign to the “Adjustment” field | String (100) |  | No |
| Notes | The “Customer Notes” that should be displayed in the invoice PDF | String (5000) |  | No |
| Terms & Conditions | The “Terms and conditions” that should be displayed in the invoice PDF | String (10000) |  | No |
| PayPal | Enter “false” if not applicable. If you want to associate it as a payment option, enter the required payment mode | String | false/Standard/Business Payments | No |
| Authorize.Net | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Payflow Pro | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Stripe | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| 2Checkout | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Braintree | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Forte | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| WorldPay | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Payments Pro | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Square | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| WePay | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| GoCardless | Enter “true” if you want to have this as a payment option for the invoice | Boolean | true/false | No |
| Partial Payments | Enter “true” if you wish to allow the contact to make partial payments for the invoice | Boolean | true/false | No |
| Template Name | Name of the template you wish to assign for the invoice PDF | String (50) |  | No |

## Contacts

| Field Name | Description | Field Specification | Allowed Values | Is Mandatory |
| --- | --- | --- | --- | --- |
| Salutation | Salutation you wish to provide to the contact | String | Mr/Mrs/Miss/Dr/Ms | No |
| First Name | First name of the contact | String (100) |  | No |
| Last Name | Last name of the contact | String (100) |  | No |
| Company Name | The company to which the contact belongs to | String (100) |  | No |
| Display Name | The name that will be shown on invoices, expenses created for this contact. | String (100) |  | Yes |
| EmailID | Email address of the contact | String (250) |  | No |
| Phone | Work phone number of the contact | Number (50) |  | No |
| MobilePhone | Mobile number of the contact | Number (50) |  | No |
| Website | Website of your contact | String (225) |  | No |
| Is Tracked For MOSS | Enable this option if the contact is a consumer in other European Union member state. Sale of digital services will be recorded in MOSS report. | Boolean | true/false | No |
| Currency Code | The currency in which you would like to create transactions for the contact | String |  | No |
| Payment Terms | Number of days within which the contact needs to pay his/her invoices. Net 15 means the contact has to pay his/her invoices within 15 days from the invoice date | String | Net 15/Net 30/Net 45/Net 60/Due end of the month/Due end of next month/Due on Receipt | No |
| Price List | Name of the price list you wish to associate to the contact | String (100) |  | No |
| Facebook | Facebook ID of the contact | String (100) |  | No |
| Twitter | Twitter ID of the contact | String (100) |  | No |
| Billing Attention | The recipient name in the organization your contact belongs to – the intended recipient to whom the package should be delivered (if any) | String (100) |  | No |
| Billing Address | Street address (line 1) of the billing address of the contact | String (500) |  | No |
| Billing Street2 | Street address (line 2) of the billing address of the contact | String (225) |  | No |
| Billing City | City your contact belongs to | String (50) |  | No |
| Billing State | State your contact belongs to | String (50) |  | No |
| Billing Country | Country your contact belongs to | String (50) |  | No |
| Billing Code | Zip/postal code of the contact's billing address | Number/String |  | No |
| Billing Phone | Phone number to be displayed in the billing address | Number (50) |  | No |
| Billing Fax | Fax number of the contact | Number (50) |  | No |
| Shipping Attention | The recipient name in the organization your contact belongs to – the intended recipient to whom the package should be delivered (if any) | String (100) |  | No |
| Shipping Address | Street address (line 1) of the billing address of the contact | String (500) |  | No |
| Shipping Street2 | Street address (line 2) of the billing address of the contact | String (225) |  | No |
| Shipping City | City your contact belongs to | String (50) |  | No |
| Shipping State | State your contact belongs to | String (50) |  | No |
| Shipping Country | Country your contact belongs to | String (50) |  | No |
| Shipping Code | Zip/postal code of the contact's billing address | Number/String |  | No |
| Shipping Phone | Phone number to be displayed in the billing address | Number (50) |  | No |
| Shipping Fax | Fax number of the contact | Number (50) |  | No |
| Owner Name | Name of your organization user whom you like to assign as owner for the contact | String (100) |  | No |
| Notes | Remarks you would like to enter about the contact. It's only for your internal use | String (5000) |  | No |
