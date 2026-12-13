
/* DEEP WATER OFFSHORE — WEBSITE CONNECTION
   Supabase jobs, candidate applications, CV uploads and employer enquiries.
*/

(() => {
  const SUPABASE_URL = "https://nvlijjtrtuxqloecomng.supabase.co";
  const SUPABASE_KEY = "sb_publishable_ypnR8e8esYm22f7FL1p2Fw_6is24MXe";
  const CV_BUCKET = "candidate-cvs";

  function startWebsite() {
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const style = document.createElement("style");
    style.textContent = `
      .dw-job-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px;margin-top:25px}
      .dw-job-card{background:#fff;border:1px solid #e5eaf0;border-radius:15px;padding:25px;box-shadow:0 8px 25px #071b3010}
      .dw-job-card h3{color:#10243a;margin:0 0 12px;font-size:21px}
      .dw-job-meta{color:#607080;font-size:14px;line-height:1.9;margin-bottom:14px}
      .dw-job-card p{color:#536273;line-height:1.7}
      .dw-apply-btn{display:inline-block;border:0;border-radius:7px;padding:13px 22px;background:#c9a45c;color:#101b2b;font-weight:700;cursor:pointer}
      .dw-modal{position:fixed;inset:0;background:#061526dd;z-index:99999;display:none;align-items:center;justify-content:center;padding:16px;overflow-y:auto}
      .dw-modal.dw-open{display:flex}
      .dw-modal-box{background:#fff;width:100%;max-width:620px;max-height:92vh;overflow-y:auto;border-radius:15px;padding:25px;position:relative}
      .dw-modal-box h2{color:#10243a;margin-top:0}
      .dw-modal-box label{display:block;font-weight:600;font-size:14px;margin:13px 0 6px;color:#24364a}
      .dw-modal-box input,.dw-modal-box textarea{box-sizing:border-box;width:100%;padding:12px;border:1px solid #d7dee7;border-radius:7px;font:inherit}
      .dw-modal-box textarea{min-height:100px;resize:vertical}
      .dw-modal-actions{display:flex;gap:12px;align-items:center;margin-top:18px;flex-wrap:wrap}
      .dw-close{position:absolute;right:17px;top:12px;border:0;background:none;font-size:28px;cursor:pointer;color:#344}
      .dw-status{margin-top:14px;padding:12px;border-radius:7px;display:none;line-height:1.5}
      .dw-status.dw-show{display:block}
      .dw-status.dw-error{background:#fff0f0;color:#a32121}
      .dw-status.dw-success{background:#eaf8ef;color:#176b37}
      .dw-loading{color:#64748b;padding:20px 0}
      @media(max-width:600px){.dw-modal-box{padding:20px}}
    `;
    document.head.appendChild(style);

    // Application form modal
    const modal = document.createElement("div");
    modal.className = "dw-modal";
    modal.id = "dwApplicationModal";
    modal.innerHTML = `
      <div class="dw-modal-box">
        <button class="dw-close" type="button" aria-label="Close">&times;</button>
        <h2>Apply for this Position</h2>
        <p id="dwSelectedJob" style="color:#64748b"></p>
        <form id="dwApplicationForm">
          <label>Full Name *</label>
          <input name="full_name" required autocomplete="name" placeholder="Your full name">

          <label>Email Address *</label>
          <input name="email" type="email" required autocomplete="email" placeholder="you@example.com">

          <label>Phone Number *</label>
          <input name="phone" type="tel" required autocomplete="tel" placeholder="Your phone number">

          <label>Country *</label>
          <input name="country" required placeholder="Your country">

          <label>Years of Offshore Experience</label>
          <input name="experience" placeholder="e.g. 5 years">

          <label>Upload CV (PDF, DOC or DOCX — maximum 5 MB) *</label>
          <input name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required>

          <label>Cover Message</label>
          <textarea name="cover_message" placeholder="Tell us briefly about your experience and suitability for this role."></textarea>

          <div class="dw-modal-actions">
            <button class="dw-apply-btn" type="submit" id="dwSubmitApplication">Submit Application</button>
            <button type="button" class="dw-close-secondary" style="padding:12px 18px;border:1px solid #ddd;background:white;border-radius:7px;cursor:pointer">Cancel</button>
          </div>
          <div class="dw-status" id="dwApplicationStatus" role="status"></div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    let selectedJobId = null;
    let selectedJobTitle = "";

    const statusMessage = (element, message, success) => {
      element.textContent = message;
      element.className = "dw-status dw-show " + (success ? "dw-success" : "dw-error");
    };

    const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);

    function closeModal() {
      modal.classList.remove("dw-open");
    }

    modal.querySelector(".dw-close").addEventListener("click", closeModal);
    modal.querySelector(".dw-close-secondary").addEventListener("click", closeModal);
    modal.addEventListener("click", event => {
      if (event.target === modal) closeModal();
    });

    function openApplication(job) {
      selectedJobId = job.id;
      selectedJobTitle = job.title;
      document.getElementById("dwSelectedJob").textContent = job.title;
      document.getElementById("dwApplicationStatus").className = "dw-status";
      document.getElementById("dwApplicationForm").reset();
      modal.classList.add("dw-open");
    }

    // Find and display published jobs
    async function loadJobs() {
      const placeholders = [...document.querySelectorAll(".job-empty")];
      const placeholder = placeholders.find(el =>
        /new opportunities coming soon/i.test(el.textContent)
      ) || placeholders[0];

      if (!placeholder) {
        console.warn("Deep Water: Could not find the jobs placeholder (.job-empty).");
        return;
      }

      const container = document.createElement("div");
      container.className = "dw-job-grid";
      placeholder.replaceWith(container);
      container.innerHTML = '<p class="dw-loading">Loading available offshore opportunities...</p>';

      const { data: jobs, error } = await db
        .from("jobs")
        .select("id,title,department,location,employment_type,salary,description,requirements,created_at")
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Could not load jobs:", error);
        container.innerHTML = "<p>We are unable to load job opportunities right now. Please check again shortly.</p>";
        return;
      }

      if (!jobs || jobs.length === 0) {
        container.innerHTML = `
          <div class="dw-job-card">
            <h3>New Opportunities Coming Soon</h3>
            <p>Our recruitment team is preparing new offshore opportunities. Please check back soon.</p>
          </div>`;
        return;
      }

      container.innerHTML = jobs.map(job => `
        <article class="dw-job-card">
          <h3>${escapeHTML(job.title)}</h3>
          <div class="dw-job-meta">
            ${job.department ? "Department: " + escapeHTML(job.department) + "<br>" : ""}
            ${job.location ? "Location: " + escapeHTML(job.location) + "<br>" : ""}
            ${job.employment_type ? "Employment: " + escapeHTML(job.employment_type) + "<br>" : ""}
            ${job.salary ? "Salary: " + escapeHTML(job.salary) : ""}
          </div>
          <p>${escapeHTML(job.description || "Contact our recruitment team for further details about this opportunity.")}</p>
          <button class="dw-apply-btn" type="button" data-job-id="${escapeHTML(job.id)}">Apply Now</button>
        </article>
      `).join("");

      container.querySelectorAll("[data-job-id]").forEach(button => {
        button.addEventListener("click", () => {
          const job = jobs.find(item => String(item.id) === button.dataset.jobId);
          if (job) openApplication(job);
        });
      });
    }

    // Submit candidate application and upload CV privately
    document.getElementById("dwApplicationForm").addEventListener("submit", async event => {
      event.preventDefault();

      const form = event.currentTarget;
      const submitButton = document.getElementById("dwSubmitApplication");
      const status = document.getElementById("dwApplicationStatus");
      const file = form.elements.cv.files[0];

      if (!selectedJobId) {
        statusMessage(status, "Please select a job before applying.", false);
        return;
      }

      if (!file) {
        statusMessage(status, "Please attach your CV.", false);
        return;
      }

      const allowedExtensions = /\.(pdf|doc|docx)$/i;
      if (!allowedExtensions.test(file.name)) {
        statusMessage(status, "Please upload your CV as a PDF, DOC or DOCX file.", false);
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        statusMessage(status, "Your CV must not exceed 5 MB.", false);
        return;
      }

      submitButton.disabled = true;
      submitButton.textContent = "Submitting...";
      status.className = "dw-status";

      let uploadedPath = null;

      try {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const folder = crypto.randomUUID();
        uploadedPath = `applications/${folder}/${safeName}`;

        const { error: uploadError } = await db.storage
          .from(CV_BUCKET)
          .upload(uploadedPath, file, {
            cacheControl: "3600",
            upsert: false
          });

        if (uploadError) throw uploadError;

        const application = {
          job_id: selectedJobId,
          full_name: form.elements.full_name.value.trim(),
          email: form.elements.email.value.trim(),
          phone: form.elements.phone.value.trim(),
          country: form.elements.country.value.trim(),
          experience: form.elements.experience.value.trim(),
          cv_path: uploadedPath,
          cover_message: form.elements.cover_message.value.trim(),
          status: "pending"
        };

        const { error: insertError } = await db
          .from("applications")
          .insert([application]);

        if (insertError) {
          await db.storage.from(CV_BUCKET).remove([uploadedPath]);
          uploadedPath = null;
          throw insertError;
        }

        form.reset();
        statusMessage(status, "Your application has been submitted successfully. Thank you for applying!", true);
      } catch (error) {
        console.error("Application submission error:", error);
        statusMessage(status, error.message || "We could not submit your application. Please try again.", false);
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Application";
      }
    });

    // Connect existing contact form to employer enquiries
    const contactForm = document.querySelector("#contactForm");

    if (contactForm) {
      contactForm.addEventListener("submit", async event => {
        event.preventDefault();
        event.stopImmediatePropagation();

        const form = event.currentTarget;
        const submitButton = form.querySelector('[type="submit"]');
        const firstName = form.querySelector('[name="firstName"]')?.value.trim() || "";
        const lastName = form.querySelector('[name="lastName"]')?.value.trim() || "";
        const contactName = `${firstName} ${lastName}`.trim();
        const email = form.querySelector('[name="email"]')?.value.trim() || "";
        const phone = form.querySelector('[name="phone"]')?.value.trim() || "";
        const interest = form.querySelector('[name="interest"]')?.value || "General enquiry";
        const sector = form.querySelector('[name="sector"]')?.value || "";
        const message = form.querySelector('[name="message"]')?.value.trim() || "";

        let status = form.querySelector(".dw-contact-status");
        if (!status) {
          status = document.createElement("div");
          status.className = "dw-contact-status dw-status";
          status.setAttribute("role", "status");
          form.appendChild(status);
        }

        const companyField = form.querySelector('[name="companyName"]');
        const companyName = companyField?.value.trim() ||
          (/employer|hire|recruit/i.test(interest) ? contactName : "Individual enquiry");

        if (!email || !contactName || !message) {
          statusMessage(status, "Please complete your name, email and message.", false);
          return;
        }

        if (submitButton) {
          submitButton.disabled = true;
          submitButton.textContent = "Sending...";
        }

        try {
          const { error } = await db.from("employer_enquiries").insert([{
            company_name: companyName || "General enquiry",
            contact_name: contactName,
            email,
            phone,
            workforce_requirement: [interest, sector].filter(Boolean).join(" — "),
            message,
            status: "new"
          }]);

          if (error) throw error;

          form.reset();
          statusMessage(status, "Thank you. Your enquiry has been received. Our team will be in touch.", true);
        } catch (error) {
          console.error("Enquiry submission error:", error);
          statusMessage(status, error.message || "Your enquiry could not be sent. Please try again.", false);
        } finally {
          if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Send Message";
          }
        }
      }, true);
    } else {
      console.warn("Deep Water: Contact form #contactForm was not found.");
    }

    loadJobs();
  }

  // Load Supabase library if the homepage has not already loaded it.
  if (window.supabase) {
    startWebsite();
  } else {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = startWebsite;
    script.onerror = () => console.error("Could not load the Supabase library.");
    document.head.appendChild(script);
  }
})();
