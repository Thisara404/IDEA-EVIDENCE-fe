import React from 'react';

/** Shared, card-less header for workspace tabs: title, one short line, actions on the right. */
export function TabHeader({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h2 className="text-xl font-semibold text-pri">{title}</h2>
        {description && (
          <p className="mt-1 text-[14.5px] leading-relaxed text-sec">{description}</p>
        )}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
