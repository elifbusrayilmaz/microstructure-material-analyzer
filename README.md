<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/4b742963-1af1-48d3-93d4-9299ba5f9629

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
Microstructure Material Analyzer

AI-Assisted Metallurgical Microstructure Analysis Platform

About the Project

Microstructure Material Analyzer is a personal software project that aims to combine materials science, metallurgical characterization and artificial intelligence.

The application provides an interface where users can upload their own microstructure images or explore predefined microstructure images of selected materials. It aims to support the interpretation of microstructural features and the evaluation of material properties through AI-assisted reports.

Key Features

* Image Upload: Users can upload their own metallographic microstructure images.
* Material Library: Access to predefined microstructure images of selected materials.
* Microstructural Parameters: Analysis inputs include porosity ratio, pore count, maximum and average pore diameter, and grain size.
* AI-Assisted Reporting: Generates reports covering microstructural characteristics, potential defects, possible mechanical effects and manufacturing recommendations.
* Aerospace Materials Focus: Includes material examples relevant to aerospace applications.

Technologies Used

* TypeScript
* React
* Vite
* Express.js
* Google Gemini API

Getting Started

Prerequisites

* Node.js
* npm
* Google Gemini API key

Installation

1. Clone the repository:
    git clone https://github.com/elifbusrayilmaz/microstructure-material-analyzer.git
2. Navigate to the project directory:
    cd microstructure-material-analyzer
3. Install dependencies:
    npm install
4. Create a .env.local file and add your API key:
    GEMINI_API_KEY=your_api_key
5. Start the development server:
    npm run dev

Important Note

This project is an experimental educational prototype and is not a validated industrial inspection or certification system.

AI-generated interpretations and recommendations require verification by qualified materials engineers and experimental testing. Simulated reports may be used when the AI service is unavailable.

Future Development

Potential development directions include:

* Improving quantitative microstructure image analysis.
* Incorporating experimentally validated material datasets.
* Expanding the material database.
* Exploring relationships between microstructure, processing and mechanical properties.
* Developing more reliable AI-assisted material characterization methods.

Author

Elif Büşra Yılmaz

Metallurgical and Materials Engineering Student
Bursa Technical University

GitHub Repository
