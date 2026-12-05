import React from "react";

function PageIntro({ eyebrow, title, description, children }) {
  return <div className="page-intro"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="intro-actions">{children}</div></div>;
}

export default PageIntro;
