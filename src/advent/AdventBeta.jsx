import Replay from "../Replay.jsx";
import React, { useEffect, useRef } from "react";
import { mountCalendar } from "./calendar.js";
import css from "./calendar.css?inline";
import logo from "../assets/logo-v2.png";
import art from "./winter.webp";

export default function AdventBeta({ songs, onOpen, testJump = false }) {
  const host = useRef(null);
  const library = useRef(songs);
  library.current = songs;
  const openAction = useRef(onOpen);
  openAction.current = onOpen;
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({mode:"open"});
    return mountCalendar(root, {css, art, logo, testJump, onOpen: () => openAction.current?.(), getSongs: () => library.current || []});
  }, [testJump]);
  return <>{testJump && <Replay />}<div ref={host} /></>;
}
