(function () {
  "use strict";

  var LEAD_EVENTS_BY_FORM_ID = {
    "4a432a7b-16c2-4734-8a20-3c2b4af74246": { method: "implementation_guide", funnelLevel: "middle" },
    "62895e64-92ee-49af-9cf0-8a491fc47e1f": { method: "manufacturing_workflow", funnelLevel: "middle" },
    "f80f4546-168f-478a-83e3-d8515921d53a": { method: "spreadsheet_readiness_checklist", funnelLevel: "middle" },
    "35b77591-64ce-417f-9ce9-2c0e5af30419": { method: "erp_warning_signs", funnelLevel: "middle" },
    "072de23b-0398-4bb2-85b6-c88115fe276b": { method: "demo_request", funnelLevel: "bottom" },
    "efc11f49-51aa-4312-bbef-4945ae45aeae": { method: "strategy_call", funnelLevel: "bottom" },
    "7bc569f0-a87b-487d-aca2-9adf7988bac4": { method: "erp_assessment", funnelLevel: "middle" },
    "63ddf8b0-3b4f-49a7-8ed2-d457c2f07ace": { method: "newsletter_signup", funnelLevel: "top" }
  };

  function trackLead(form, complete) {
    var definition = LEAD_EVENTS_BY_FORM_ID[form.dataset.formId];
    if (!definition || getCookie("cookie_consent") !== "accepted" || typeof window.gtag !== "function") {
      complete();
      return;
    }

    var completed = false;
    var timeoutId;

    function completeOnce() {
      if (completed) return;
      completed = true;
      if (timeoutId) window.clearTimeout(timeoutId);
      complete();
    }

    timeoutId = window.setTimeout(completeOnce, 1000);

    var eventParameters = {
      method: definition.method,
      lead_source: "website_form",
      funnel_level: definition.funnelLevel,
      form_id: form.dataset.formId,
      event_callback: completeOnce
    };

    window.gtag("event", definition.method, eventParameters);
  }

  function getCookie(name) {
    var prefix = name + "=";
    var cookies = document.cookie ? document.cookie.split(";") : [];

    for (var index = 0; index < cookies.length; index += 1) {
      var cookie = cookies[index].trim();
      if (cookie.indexOf(prefix) === 0) return decodeURIComponent(cookie.slice(prefix.length));
    }

    return "";
  }

  function setSubmitting(form, submitting) {
    var button = form.querySelector("button[type='submit']");
    if (!button) return;

    if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent;
    button.disabled = submitting;
    button.textContent = submitting ? "Sending…" : button.dataset.defaultText;
  }

  function setStatus(form, message, type) {
    var status = form.querySelector(".fraction-form-status");
    if (!status) return;

    status.textContent = message;
    status.className = "fraction-form-status" + (type ? " is-" + type : "");
  }

  function updatePhoneRequirement(form) {
    var phone = form.querySelector("input[name='phone']");
    var preference = form.querySelector("input[name='preferred_contact_method']:checked");
    var requirement = form.querySelector(".fraction-phone-requirement");
    if (!phone || !preference) return;

    var required = preference.value === "Telephone";
    phone.required = required;
    phone.setAttribute("aria-required", required ? "true" : "false");
    if (requirement) requirement.textContent = required ? "(required for telephone contact)" : "(optional)";
  }

  function completeSubmission(form) {
    if (form.resourceUrl) {
      var url = form.resourceUrl;
      delete form.resourceUrl;
      form.reset();
      setSubmitting(form, false);
      setStatus(form, "Your PDF is ready. We’ll also email you a copy. ", "success");
      var status = form.querySelector(".fraction-form-status");
      if (status) {
        var link = document.createElement("a");
        link.href = url;
        link.textContent = "Download again";
        status.appendChild(link);
      }
      window.location.assign(url);
      return;
    }
    var redirectUrl = form.dataset.redirectUrl;
    if (redirectUrl) {
      window.location.assign(redirectUrl);
      return;
    }

    var successMessage = form.dataset.successMessage || "Thanks — your details have been received.";
    form.reset();
    updatePhoneRequirement(form);
    setStatus(form, successMessage, "success");
    setSubmitting(form, false);
  }

  async function submitToCMO(form) {
    var definition = LEAD_EVENTS_BY_FORM_ID[form.dataset.formId];
    if (!form.dataset.cmoUrl || (!definition && form.dataset.formId !== "8171a28f-ab97-42cf-8b2f-2afe737c4f7e")) {
      throw new Error("Missing form configuration");
    }
    var data = new FormData(form);
    var permission = form.querySelector("input[name='marketing']");
    var marketing = !!(permission && permission.checked);
    data.delete("marketing");
    data.delete("website");
    var fields = Object.fromEntries(data);
    var page = definition && window.fractionCampaignUrl ? window.fractionCampaignUrl() :
      window.location.origin + window.location.pathname;
    // CMO accepts up to 300 characters in the existing activity source field.
    if (definition && window.fractionEntry && getCookie("cookie_consent") === "accepted") {
      fields.lead_source_detail = [fields.lead_source_detail, window.fractionEntry]
        .filter(Boolean).join(" | ").slice(0, 300);
    }
    var payload = {
      form: definition ? definition.method : "customer_survey",
      fields: fields,
      page: page,
      marketing: marketing,
      notice: marketing ? permission.nextElementSibling.textContent.trim() : "",
      analytics: getCookie("cookie_consent") === "accepted",
      ads: getCookie("ad_measurement") === "accepted"
    };
    // Retry an ambiguous network failure with the same submission ID.
    var signature = JSON.stringify(payload);
    if (form.lastPayload !== signature) {
      form.submissionId = window.crypto.randomUUID();
      form.lastPayload = signature;
    }
    payload.id = form.submissionId;
    var response = await fetch(form.dataset.cmoUrl, {
      method: "POST", credentials: "same-origin", redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    var result = response.ok && await response.json();
    if (!result || result.accepted !== true) throw new Error("Submission failed");
    if (result.pdf_version && /^[a-f0-9-]{36}$/.test(result.pdf_version)) {
      var endpoint = new URL(form.dataset.cmoUrl, window.location.href);
      form.resourceUrl = new URL("../lead-magnets/pdf/" + result.pdf_version, endpoint).href;
    }
    delete form.lastPayload;
    delete form.submissionId;
  }

  function initialiseForm(form) {
    var preferences = form.querySelectorAll("input[name='preferred_contact_method']");
    preferences.forEach(function (preference) {
      preference.addEventListener("change", function () { updatePhoneRequirement(form); });
    });
    updatePhoneRequirement(form);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      setStatus(form, "", "");

      if (form.querySelector("input[name='website']").value) {
        completeSubmission(form);
        return;
      }

      setSubmitting(form, true);
      submitToCMO(form)
        .then(function () {
          form.dispatchEvent(new CustomEvent('fraction:submitted'));
          trackLead(form, function () { completeSubmission(form); });
        })
        .catch(function (error) {
          console.error("Website form submission failed", error);
          setStatus(form, "Sorry, something went wrong. Please call us on +44 (0)191 300 1219.", "error");
          setSubmitting(form, false);
        });
    });
  }

  function initialiseForms() {
    document.querySelectorAll("[data-cmo-url]").forEach(initialiseForm);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiseForms);
  } else {
    initialiseForms();
  }
})();
