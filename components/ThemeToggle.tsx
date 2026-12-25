 "use client";
import { useEffect, useState } from "react";
export function ThemeToggle(){const [dark,setDark]=useState(false);useEffect(()=>{const saved=localStorage.getItem("prima-theme");const d=saved==="dark";setDark(d);document.documentElement.dataset.theme=d?"dark":"light"},[]);function toggle(){const d=!dark;setDark(d);document.documentElement.dataset.theme=d?"dark":"light";localStorage.setItem("prima-theme",d?"dark":"light")}return <button className="theme" onClick={toggle} aria-label="Toggle day and night mode">{dark?"☀️":"🌙"}</button>}
