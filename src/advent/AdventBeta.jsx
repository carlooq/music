import React, { useEffect, useRef } from "react";
import { mountCalendar } from "./calendar.js";
import css from "./calendar.css?inline";
import logo from "../assets/logo-v2.png";
import art from "./winter.webp";

export default function AdventBeta() {
  const host = useRef(null);
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({mode:"open"});
    return mountCalendar(root, {css, art, logo, adminPreview: true});
  }, []);
  return <div ref={host} />;
}
