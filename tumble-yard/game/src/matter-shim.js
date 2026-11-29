// Re-export the vendored Matter.js globals as ES module bindings.
// matter.min.js is loaded as a classic script before main.js, so window.Matter exists.
const M = window.Matter;
export const Engine = M.Engine;
export const Bodies = M.Bodies;
export const Body = M.Body;
export const Composite = M.Composite;
export const Constraint = M.Constraint;
export const Events = M.Events;
export const Mouse = M.Mouse;
export const MouseConstraint = M.MouseConstraint;
export const Render = M.Render;
export const Vector = M.Vector;
