import React from "react";
import { createRoot } from "react-dom/client";
import RegistrationForm from "./components/RegistrationForm";
import "./styles/helper.css";
import "./styles/registration-form.css";

export function initializeRegistrationForm(): void {
  const container = document.getElementById("snap-b2b-registration-form");
  if (container && window.snapB2bRegistrationFormData) {
    try {
      const root = createRoot(container);
      root.render(<RegistrationForm />);
    } catch (error) {
      console.error("Error initializing React registration form:", error);
    }
  } else {
    // Container or data not ready
  }
}

export function handleAppEmbed(): void {
  const snapB2BForm = document.getElementById("snap-b2b-registration-form");
  const page = document.getElementById("sb2b-page-content");

  if (page && snapB2BForm && window.snapB2bRegistrationFormData) {
    try {
      page.appendChild(snapB2BForm);
      const root = createRoot(snapB2BForm);
      root.render(<RegistrationForm />);
    } catch (error) {
      console.error("Error handling app embed registration form:", error);
    }
  }
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      const page = document.getElementById("sb2b-page-content");
      if (page) {
        handleAppEmbed();
      } else {
        initializeRegistrationForm();
      }
    });
  } else {
    setTimeout(() => {
      const page = document.getElementById("sb2b-page-content");
      if (page) {
        handleAppEmbed();
      } else {
        initializeRegistrationForm();
      }
    }, 200);
  }
}

export { RegistrationForm };
