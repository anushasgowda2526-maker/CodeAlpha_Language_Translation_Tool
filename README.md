# LinguaPro – Intelligent Language Translation Platform

LinguaPro is an AI-powered multilingual translation platform built with **React, TypeScript, and Google Gemini**. It helps users translate text between languages with support for different tones, alternative phrasings, and contextual explanations.

## Features

- **Multilingual Translation:** Translate text between supported languages.
- **Automatic Language Detection:** Detect the source language automatically.
- **Tone Selection:** Choose Standard, Formal, Casual, Business, or Technical tone.
- **Alternative Translations:** Explore different ways to express the same meaning.
- **Context & Nuance Notes:** Understand the meaning and context of translations.
- **Translation History:** Access previously translated text.
- **Saved Translations:** Keep useful translations for later.
- **Language Library:** Browse and search available languages.
- **Kannada Support:** Translate Kannada text and view romanization where supported.
- **User Settings:** Customize application preferences.

## Tech Stack

- React
- TypeScript
- Vite
- Google Gemini API
- CSS

## Run Locally

### Prerequisites

- Node.js
- A Google Gemini API key

### Installation

1. Clone this repository:

   ```bash
   git clone https://github.com/anushasgowda2526-maker/CodeAlpha_Language_Translation_Tool.git
   ```

2. Open the project folder:

   ```bash
   cd CodeAlpha_Language_Translation_Tool
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env.local` file in the project root and add your Gemini API key:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the local URL displayed in your terminal.

## API Configuration

LinguaPro uses the Google Gemini API for AI-powered translation.

Get your API key from [Google AI Studio](https://aistudio.google.com/).

**Security:** Keep your API key private. Never upload `.env.local` or expose your API key in public code.

## Project Structure

```text
CodeAlpha_Language_Translation_Tool/
├── src/
│   ├── assets/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── services/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

## Project Information

**Project Name:** LinguaPro – Intelligent Language Translation Platform

**Internship:** CodeAlpha – Artificial Intelligence Internship

**Task:** Language Translation Tool

## Repository

[GitHub – CodeAlpha Language Translation Tool](https://github.com/anushasgowda2526-maker/CodeAlpha_Language_Translation_Tool)

## AI Studio

[View LinguaPro in Google AI Studio](https://ai.studio/apps/ccb460c9-fb62-4742-badc-4078f6962822)
