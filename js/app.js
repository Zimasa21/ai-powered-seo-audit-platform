document.addEventListener("DOMContentLoaded", () => {

  // ==========================================
  // INITIALISE LUCIDE ICONS
  // ==========================================

  if (window.lucide) {
    window.lucide.createIcons();
  }


  // ==========================================
  // SEO WORKSPACE DATE FILTER
  // ==========================================

  const dateButton = document.getElementById("dateFilterButton");
  const dateDropdown = document.getElementById("dateDropdown");
  const dateLabel = document.getElementById("selectedDateLabel");

  const startDate = document.getElementById("startDate");
  const endDate = document.getElementById("endDate");
  const applyDateRange = document.getElementById("applyDateRange");
  const dateError = document.getElementById("dateError");


  // Open and close date dropdown
  if (dateButton && dateDropdown) {

    dateButton.addEventListener("click", () => {
      const isOpen = dateDropdown.classList.toggle("show");

      dateButton.setAttribute("aria-expanded", isOpen);
    });


    // Quick date filters
    document.querySelectorAll("[data-filter]").forEach(button => {

      button.addEventListener("click", () => {

        const filter = button.dataset.filter;

        document.querySelectorAll("[data-filter]").forEach(item => {
          item.classList.remove("active");
        });

        button.classList.add("active");

        if (filter === "today") {
          dateLabel.textContent = "Today";
        } else {
          dateLabel.textContent = `Last ${filter} days`;
        }

        // Clear custom dates
        if (startDate) startDate.value = "";
        if (endDate) endDate.value = "";
        if (dateError) dateError.textContent = "";

        dateDropdown.classList.remove("show");
        dateButton.setAttribute("aria-expanded", "false");

        console.log("Selected date filter:", filter);

      });

    });


    // Apply custom date range
    if (applyDateRange) {

      applyDateRange.addEventListener("click", () => {

        const from = startDate.value;
        const to = endDate.value;

        dateError.textContent = "";

        if (!from || !to) {
          dateError.textContent = "Please select both dates.";
          return;
        }

        if (from > to) {
          dateError.textContent = "The start date cannot be after the end date.";
          return;
        }

        // Remove active quick filter
        document.querySelectorAll("[data-filter]").forEach(item => {
          item.classList.remove("active");
        });

        // Update date label
        dateLabel.textContent = `${from} – ${to}`;

        // Close dropdown
        dateDropdown.classList.remove("show");
        dateButton.setAttribute("aria-expanded", "false");

        console.log("Selected date range:", {
          from: from,
          to: to
        });

      });

    }


    // Close dropdown when clicking outside
    document.addEventListener("click", event => {

      if (!event.target.closest(".date-filter")) {
        dateDropdown.classList.remove("show");
        dateButton.setAttribute("aria-expanded", "false");
      }

    });

  }


  
  // ==========================================
  // WEBSITE SEO AUDIT FORM - API CONNECTION
  // ==========================================

  const form = document.getElementById("auditForm");
  const urlInput = document.getElementById("websiteUrl");
  const message = document.getElementById("formMessage");
  const analyseButton = document.getElementById("analyseButton");
  const resultsSection = document.getElementById("auditResults");
  const resultsContent = document.getElementById("auditResultsContent");

  const API_URL = "http://127.0.0.1:8000/api/analyze";

  if (form && urlInput && message) {

    form.addEventListener("submit", async (event) => {

      event.preventDefault();

      const enteredUrl = urlInput.value.trim();

      let parsedUrl;

      try {
        parsedUrl = new URL(enteredUrl);
      } catch {
        message.textContent = "Please enter a valid website URL, including https://";
        return;
      }

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        message.textContent = "Please enter an HTTP or HTTPS website URL.";
        return;
      }

      message.textContent = "Analysing your website. Please wait...";
      message.classList.remove("message-error");

      analyseButton.disabled = true;
      analyseButton.textContent = "Analysing...";

      if (resultsSection) {
        resultsSection.hidden = true;
      }

      try {

        const response = await fetch(API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            url: parsedUrl.href
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Website analysis failed.");
        }

        message.textContent = "Website analysis completed successfully.";

        displayAuditResults(data);

      } catch (error) {

        message.textContent = error.message;
        message.classList.add("message-error");

        console.error("SEO audit error:", error);

      } finally {

        analyseButton.disabled = false;
        analyseButton.textContent = "Analyse Website";

      }

    });

  }


  // ==========================================
  // DISPLAY AUDIT RESULTS
  // ==========================================

  function displayAuditResults(data) {

    if (!resultsSection || !resultsContent) return;

    resultsContent.replaceChildren();

    const aiScore = data.ai_readiness_score ??
      (data.ai_checks?.length
        ? Math.round(
            data.ai_checks.filter(item => item.passed).length /
            data.ai_checks.length * 100
          )
        : 0);

    function addText(parent, tag, text, className = "") {
      const element = document.createElement(tag);
      element.textContent = text;

      if (className) {
        element.className = className;
      }

      parent.appendChild(element);
      return element;
    }

    // Website URL
    addText(resultsContent, "p", "Website: " + data.url);

    // Scores
    const scoreGrid = document.createElement("div");
    scoreGrid.className = "audit-score-grid";

    const seoCard = document.createElement("div");
    seoCard.className = "audit-score-card";

    addText(seoCard, "h3", "SEO Health Score");
    addText(seoCard, "p", `${data.seo_health_score}/100`, "audit-score");

    const aiCard = document.createElement("div");
    aiCard.className = "audit-score-card";

    addText(aiCard, "h3", "AI Readiness Score");
    addText(aiCard, "p", `${aiScore}/100`, "audit-score");

    scoreGrid.append(seoCard, aiCard);
    resultsContent.appendChild(scoreGrid);

    // Summary
    addText(resultsContent, "h3", "Audit summary");
    addText(resultsContent, "p", `HTTP status: ${data.http_status}`);
    addText(resultsContent, "p", `Issues found: ${data.issues_count}`);
    addText(resultsContent, "p", `Content opportunities: ${data.content_opportunities}`);

    // SEO checks
    addText(resultsContent, "h3", "SEO checks");

    (data.checks || []).forEach(check => {
      const row = document.createElement("div");
      row.className = "audit-result-row";

      addText(row, "strong", check.name);
      addText(
        row,
        "span",
        check.passed ? "Passed" : "Needs attention"
      );
      addText(row, "p", check.message);

      resultsContent.appendChild(row);
    });

    // AI checks
    addText(resultsContent, "h3", "AI readiness checks");

    (data.ai_checks || []).forEach(check => {
      const row = document.createElement("div");
      row.className = "audit-result-row";

      addText(row, "strong", check.name);
      addText(
        row,
        "span",
        check.passed ? "Passed" : "Needs attention"
      );
      addText(row, "p", check.message);

      resultsContent.appendChild(row);
    });

    // Issues
    addText(resultsContent, "h3", "Issues and recommendations");

    if (!data.issues?.length) {
      addText(resultsContent, "p", "No issues were detected.");
    } else {
      data.issues.forEach(issue => {
        const item = document.createElement("div");
        item.className = "audit-result-row";

        addText(item, "strong", issue.title);
        addText(item, "p", issue.description);
        addText(item, "span", "Priority: " + issue.severity);

        resultsContent.appendChild(item);
      });
    }

    resultsSection.hidden = false;
    resultsSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }



  // ==========================================
  // NAVIGATION ACTIVE STATE
  // ==========================================

  document.querySelectorAll(".nav-link[href^='#']").forEach(link => {

    link.addEventListener("click", () => {

      document.querySelectorAll(".nav-link").forEach(item => {
        item.classList.remove("active");
      });

      link.classList.add("active");

    });

  });

});

