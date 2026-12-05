import React from "react";

function CardHeading({ title, subtitle = "", action = null }) {
  return <div className="card-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

export default CardHeading;
