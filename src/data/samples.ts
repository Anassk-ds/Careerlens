export interface SampleResume {
  id: string;
  label: string;
  program: string;
  roleHint: string;
  content: string;
}

export const SAMPLE_RESUMES: SampleResume[] = [
  {
    id: 'cs-senior',
    label: 'Computer Science Senior',
    program: 'B.S. Computer Science · Full-Stack & ML Track',
    roleHint: 'Full-Stack Software Engineer',
    content: `ANANYA RAO
San Jose, CA | ananya.rao@university.edu | github.com/ananyarao-dev

EDUCATION
Bachelor of Science in Computer Science — Expected May 2026
San Jose State University | GPA: 3.82 / 4.0
Relevant Coursework: Data Structures & Algorithms, Operating Systems, Database Management Systems, Machine Learning, Computer Networks

TECHNICAL SKILLS
Languages: Python, JavaScript, TypeScript, Java, SQL, HTML/CSS
Frameworks & Libraries: React, Node.js, Express, Tailwind CSS, FastAPI, scikit-learn
Databases & Tools: MongoDB, PostgreSQL, Git, GitHub, Postman, Linux, Jupyter Notebook
Concepts: REST API Design, Agile Collaboration, Unit Testing (basic), Data Preprocessing

EXPERIENCE
Software Engineering Intern — Northstar Campus Systems (May 2025 – Aug 2025)
- Built responsive student scheduling pages in React and TypeScript used by 1,800+ undergraduates.
- Developed REST API endpoints using Node.js, Express, and MongoDB to support course bookmarking and search.
- Helped improve API response speed by optimizing MongoDB queries and adding basic request caching.
- Worked with two senior engineers on weekly sprint planning, code reviews, and bug fixes.

Undergraduate Teaching Assistant — Intro to Python (Jan 2025 – May 2025)
- Led weekly lab sessions for 35 students covering functions, dictionaries, OOP, and debugging.
- Created grading scripts in Python to streamline homework checks across 4 course sections.

PROJECTS
Campus Study Matcher (React, Node.js, Express, MongoDB, scikit-learn)
- Built a full-stack web app that matches students for study groups based on coursework and availability.
- Implemented a TF-IDF similarity scorer in Python to rank study partner recommendations.
- Handled authentication with JWT tokens and deployed the prototype on a single cloud VM.

Transit Delay Predictor (Python, Pandas, NumPy, scikit-learn)
- Cleaned 120,000 rows of public bus arrival logs and trained a random forest model to estimate delays.
- Achieved 81% accuracy on the held-out test split and plotted error distributions in Matplotlib.

LEADERSHIP
- Vice President, Women in Computing Club — organized 6 technical workshops and a 24-hour student hackathon.`,
  },
  {
    id: 'data-grad',
    label: 'Data Analytics Graduate',
    program: 'B.S. Statistics & Data Science · Analytics Track',
    roleHint: 'Junior Data Scientist',
    content: `DANIEL KIM
Austin, TX | d.kim@utexas-example.edu | linkedin.com/in/danielkim-data

EDUCATION
Bachelor of Science in Statistics & Data Science — December 2025
University of Texas at Austin | GPA: 3.74 / 4.0
Relevant Coursework: Probability & Inference, Regression Analysis, SQL for Analytics, Data Visualization, Natural Language Processing

TECHNICAL SKILLS
Languages: Python, SQL, R
Data & ML: Pandas, NumPy, scikit-learn, Matplotlib, Seaborn, NLTK, Excel (Pivot Tables, VLOOKUP)
BI & Databases: Tableau, Power BI, PostgreSQL, MySQL, Google Sheets
Tools: Git, Jupyter, Notion, Basic Docker awareness

EXPERIENCE
Data Analyst Intern — ClearPath Retail Group (Jun 2025 – Nov 2025)
- Wrote SQL queries in PostgreSQL to consolidate weekly sales, returns, and inventory metrics across 14 store locations.
- Built executive dashboards in Tableau tracking sell-through rate and seasonal margin changes.
- Automated a recurring Friday spreadsheet report in Python, saving approximately 4 hours per week.
- Presented customer retention findings to the merchandising team and recommended promo timing adjustments.

Research Assistant — Urban Mobility Lab (Sep 2024 – May 2025)
- Processed survey responses from 4,200 commuters using Python and R to evaluate bike-lane adoption.
- Applied logistic regression and k-means clustering to segment commuter travel patterns.

PROJECTS
Product Review Sentiment Explorer (Python, NLTK, scikit-learn, Streamlit)
- Scraped and cleaned 18,000 public headphone reviews to categorize positive and negative customer themes.
- Trained a logistic regression text classifier with 84% F1 score using TF-IDF features.

E-Commerce Churn Analysis (SQL, Python, Power BI)
- Modeled 90-day churn risk indicators from order frequency, discount sensitivity, and support tickets.
- Designed an interactive Power BI report highlighting at-risk cohorts for targeted email follow-ups.`,
  },
];
