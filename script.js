const form = document.getElementById("resumeForm");
const output = document.getElementById("output");
const score = document.getElementById("score");
const meterBar = document.getElementById("meterBar");
const tips = document.getElementById("tips");
const copyBtn = document.getElementById("copyBtn");
const downloadBtn = document.getElementById("downloadBtn");
const clearBtn = document.getElementById("clearBtn");

const fields = [
    "name", "role", "email", "phone", "location", "links", "summary", "skills",
    "experience", "internships", "projects", "education", "certifications",
    "achievements", "tone", "apiKey"
];

function valueOf(id) {
    return document.getElementById(id).value.trim();
}

function collectResumeData() {
    return {
        name: valueOf("name"),
        role: valueOf("role"),
        email: valueOf("email"),
        phone: valueOf("phone"),
        location: valueOf("location"),
        links: valueOf("links"),
        summary: valueOf("summary"),
        skills: valueOf("skills"),
        experience: valueOf("experience"),
        internships: valueOf("internships"),
        projects: valueOf("projects"),
        education: valueOf("education"),
        certifications: valueOf("certifications"),
        achievements: valueOf("achievements"),
        tone: valueOf("tone")
    };
}

function updateStrength() {
    const importantFields = ["name", "role", "skills", "experience", "projects", "education", "certifications", "achievements"];
    const filled = importantFields.filter((id) => valueOf(id).length > 0).length;
    const longDetails = ["skills", "experience", "projects", "education"].filter((id) => valueOf(id).length > 80).length;
    const percent = Math.min(100, Math.round(((filled / importantFields.length) * 75) + (longDetails * 6.25)));

    score.textContent = `${percent}%`;
    meterBar.style.width = `${percent}%`;

    const suggestions = [];
    if (!valueOf("role")) suggestions.push("Add a target role so the resume can match the job.");
    if (valueOf("experience").length < 80) suggestions.push("Add work details with results, tools, numbers, or responsibilities.");
    if (valueOf("projects").length < 60) suggestions.push("Add projects to show practical proof of your skills.");
    if (!valueOf("certifications")) suggestions.push("Add certificates if you have them, even short courses.");
    if (!valueOf("achievements")) suggestions.push("Add achievements, awards, leadership, volunteering, or hackathons.");

    tips.textContent = suggestions.length ? suggestions.slice(0, 3).join(" ") : "Good detail level. You are ready to generate a strong resume.";
}

function createPrompt(data) {
    return `
Create a high-quality, ATS-friendly resume as clean HTML only.

Candidate data:
- Name: ${data.name}
- Target role: ${data.role}
- Email: ${data.email}
- Phone: ${data.phone}
- Location: ${data.location}
- Links: ${data.links}
- Summary: ${data.summary}
- Skills: ${data.skills}
- Work experience: ${data.experience}
- Internships: ${data.internships}
- Projects: ${data.projects}
- Education: ${data.education}
- Certifications: ${data.certifications}
- Achievements: ${data.achievements}
- Tone: ${data.tone}

Instructions:
1. Analyze the details and choose the strongest sections.
2. Rewrite weak lines into confident resume bullet points.
3. Use action verbs and measurable impact when the data supports it.
4. Do not invent fake companies, dates, degrees, certificates, numbers, or awards.
5. If a section has no useful data, skip that section.
6. Return only clean HTML using h1, p, h2, ul, li, strong, and a tags.
7. Do not include markdown, explanations, intro text, outro text, style tags, or script tags.
`;
}

function cleanModelHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    template.content.querySelectorAll("script, style, iframe, object, embed").forEach((node) => node.remove());
    template.content.querySelectorAll("*").forEach((node) => {
        [...node.attributes].forEach((attr) => {
            if (attr.name.startsWith("on")) node.removeAttribute(attr.name);
            if (attr.name === "style") node.removeAttribute(attr.name);
        });
    });
    return template.innerHTML;
}

async function generateResume(event) {
    event.preventDefault();

    const apiKey = valueOf("apiKey");
    const data = collectResumeData();

    if (!apiKey) {
        output.classList.add("error");
        output.innerHTML = "<h2>API key needed</h2><p>Paste your Groq API key to generate the resume.</p>";
        return;
    }

    output.classList.remove("error");
    output.innerHTML = '<div class="loading">Analyzing your details and writing the resume...</div>';

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile",
                messages: [
                    { role: "system", content: "You are an expert resume writer. Return only safe, clean resume HTML." },
                    { role: "user", content: createPrompt(data) }
                ],
                temperature: 0.35
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error?.message || "The resume service returned an error.");
        }

        const html = result.choices?.[0]?.message?.content;
        if (!html) throw new Error("No resume content was returned.");

        output.innerHTML = cleanModelHtml(html);
    } catch (error) {
        output.classList.add("error");
        output.innerHTML = `<h2>Generation failed</h2><p>${error.message}</p>`;
    }
}

async function copyResume() {
    const text = output.innerText.trim();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = "Copied";
    setTimeout(() => {
        copyBtn.textContent = "Copy Resume";
    }, 1400);
}

function downloadResumePdf() {
    const text = output.innerText.trim();
    const hasResume = text && !text.includes("Your resume will appear here") && !text.includes("No resume yet");

    if (!hasResume) {
        output.classList.add("error");
        output.innerHTML = "<h2>No resume yet</h2><p>Generate the resume first, then download it as a PDF.</p>";
        return;
    }

    const oldTitle = document.title;
    const candidateName = valueOf("name") || "Resume";
    document.title = `${candidateName.replace(/\s+/g, "-")}-Resume`;
    window.print();
    document.title = oldTitle;
}

function clearForm() {
    fields.forEach((id) => {
        const field = document.getElementById(id);
        if (field && id !== "tone") field.value = "";
    });
    output.classList.remove("error");
    output.innerHTML = "<h2>Your resume will appear here</h2><p>Fill the form and generate a tailored resume with clear sections, bullet points, and stronger wording.</p>";
    updateStrength();
}

form.addEventListener("submit", generateResume);
downloadBtn.addEventListener("click", downloadResumePdf);
copyBtn.addEventListener("click", copyResume);
clearBtn.addEventListener("click", clearForm);
fields.forEach((id) => {
    const field = document.getElementById(id);
    if (field) field.addEventListener("input", updateStrength);
});
updateStrength();
