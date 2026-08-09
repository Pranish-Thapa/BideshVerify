# BideshVerify 🇳🇵

### Verify Before You Pay.

**BideshVerify** is a Nepal-focused web platform designed to help migrant workers identify potentially fraudulent foreign-employment opportunities before they pay money to manpower agencies or recruiters.

The platform verifies job information against available government/reference sources, employment data, and reported evidence, helping users make more informed decisions before proceeding with a foreign job offer.

> **BideshVerify is a decision-support and verification platform — not a scam detector.**

---

## 🎯 The Problem

Every year, many Nepali workers seek employment abroad through manpower agencies and recruiters.

Unfortunately, some workers encounter:

* Fake or misleading job offers
* Incorrect salary promises
* Unverified recruitment agencies
* Suspicious employment conditions
* Demands for excessive or unexplained payments
* Job advertisements that do not match available records
* Fraudulent recruiters impersonating legitimate manpower companies

For many workers, verifying whether an opportunity is genuine can be difficult.

**BideshVerify aims to make that verification process simpler and more accessible.**

---

## 💡 Our Solution

BideshVerify allows users to submit information about a foreign-employment opportunity and receive a structured verification result.

The platform analyzes information such as:

* Employer
* Destination country
* Job position
* Promised salary
* Recruitment/manpower agency
* Job source
* Employment details
* Available supporting evidence

The submitted information is then compared against available reference data and verification sources.

Users receive a **Trust Score from 0–100**, along with an understandable explanation of why the opportunity received that score.

---

## 🔍 How It Works

```text
          JOB OFFER
              │
              ▼
      ┌─────────────────┐
      │ Submit Offer    │
      │ Photo / PDF /   │
      │ Text / Manual   │
      └────────┬────────┘
               │
               ▼
      ┌─────────────────┐
      │ Extract & Check │
      │ Job Information │
      └────────┬────────┘
               │
               ▼
      ┌─────────────────┐
      │ Verify Against  │
      │ Reference Data  │
      │ & Evidence      │
      └────────┬────────┘
               │
               ▼
      ┌─────────────────┐
      │ Risk Evaluation │
      └────────┬────────┘
               │
               ▼
       ┌───────┴────────┐
       │                │
       ▼                ▼
   TRUST SCORE      EXPLANATION
    0 – 100          & EVIDENCE
```

---

## 🚦 Trust Results

BideshVerify presents verification results using an easy-to-understand risk classification.

| Result       | Meaning                                                                 |
| ------------ | ----------------------------------------------------------------------- |
| 🟢 **Green** | Information appears consistent with available reference data            |
| 🟡 **Amber** | Some information requires additional verification                       |
| 🔴 **Red**   | Multiple warning signals or significant inconsistencies were identified |

The result is accompanied by explanations rather than simply displaying a score.

---

## 🛡️ Key Features

### 📄 Job Offer Verification

Users can provide job-offer information through:

* Image/photo
* PDF
* Pasted text
* Manual entry

---

### 🔎 Source Verification

The platform checks the submitted job information against available reference sources and datasets.

This helps identify inconsistencies between what a recruiter claims and what available records indicate.

---

### 📊 Trust Score

Each verification produces a score between **0 and 100**.

The score is intended to help users understand the overall reliability of the information they submitted.

---

### ⚠️ Risk Indicators

Instead of simply saying that an offer is "real" or "fake", BideshVerify explains the warning signals it identifies.

Examples include:

* Salary inconsistency
* Employer mismatch
* Suspicious job details
* Unverified source
* Missing information
* Inconsistent recruitment information

---

### 🗂️ Evidence Locker

Important information associated with a verification can be organized into an evidence section.

This can help users keep track of:

* Submitted documents
* Verification results
* Supporting information
* Detected inconsistencies

---

### 👨‍👩‍👦 Family Sharing

Users can share verification results with family members before making important financial decisions regarding foreign employment.

---

## 🇳🇵 Built for Nepal

BideshVerify is designed specifically around the challenges faced by Nepali workers seeking foreign employment.

The platform focuses on making complicated verification information:

**Simple → Understandable → Evidence-based → Actionable**

---

## 🏗️ Technology

The project is built as a modern web application.

### Frontend

* React
* TypeScript
* Vite
* Tailwind CSS
* Lucide React

### Data & Verification

The verification system uses structured reference data and deterministic risk evaluation to identify inconsistencies and warning signals.

### Deployment

The application can be deployed using modern web hosting platforms such as Vercel.

---

## 📁 Project Structure

```text
BideshVerify/
│
├── public/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── data/
│   ├── services/
│   ├── utils/
│   ├── hooks/
│   └── ...
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🔐 Security

BideshVerify is designed with user privacy and data protection in mind.

Sensitive configuration values should be stored in environment variables rather than committed to the repository.

Environment files such as:

```text
.env
.env.local
.env.*.local
```

should **never be uploaded to GitHub**.

An `.env.example` file can be provided to document required configuration variables without exposing secrets.

---

## ⚠️ Important Disclaimer

BideshVerify does **not** guarantee that a job opportunity is genuine or fraudulent.

A verification result is based on the information provided by the user and the reference sources available to the platform.

A Green result does not mean an offer is guaranteed to be legitimate, and a Red result does not by itself prove criminal activity.

Users should always conduct additional verification through appropriate official channels before paying money or committing to foreign employment.

---

## 🚀 Future Development

If the project receives further funding or investment, BideshVerify could be expanded with:

* More official government data integrations
* Real-time verification APIs
* Manpower agency verification
* Employer verification
* Advanced document analysis
* Automated fraud pattern detection
* Community reporting
* Stronger identity/KYC verification
* Mobile applications
* Multilingual support
* Expanded country coverage

---

## 🎯 Vision

Our vision is to make foreign-employment verification accessible to every Nepali worker.

### **Before you trust a job offer, verify it.**

**BideshVerify — Helping Nepali workers make safer, more informed decisions about foreign employment.**

---

## 📜 License

This project is currently developed as a hackathon/MVP project.

License information can be added when the project's licensing terms are finalized.
