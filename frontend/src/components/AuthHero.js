import React from "react";
import { LayoutIcon, MapIcon, SparkleIcon, TargetIcon } from "./Icons";

const FEATURES = [
  { Icon: LayoutIcon, text: "Track every application on one board" },
  { Icon: SparkleIcon, text: "AI reads job descriptions and your resume" },
  { Icon: TargetIcon, text: "See your readiness for each target role" },
  { Icon: MapIcon, text: "Get a step-by-step plan for missing skills" },
];

// Gradient panel shown beside the login and register forms
const AuthHero = () => (
  <aside className="auth-hero">
    <h2>Land your next internship, one skill at a time.</h2>
    <p>InternSight turns the jobs you apply to into a clear plan of what to learn next.</p>
    <ul className="auth-features">
      {FEATURES.map(({ Icon, text }, i) => (
        <li key={text} className="animate-in" style={{ "--i": i + 2 }}>
          <span className="icon-badge"><Icon size={17} /></span>
          {text}
        </li>
      ))}
    </ul>
  </aside>
);

export default AuthHero;
