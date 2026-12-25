function Spinner({ label, className = "size-12" }) {
  return (
    <div role="status" className="flex flex-col items-center justify-center gap-4 text-center">
      <div className={`${className} border-4 border-primary/20 border-t-primary rounded-full animate-spin`} />
      {label ? <p className="text-black/60 font-light">{label}</p> : <span className="sr-only">Loading</span>}
    </div>
  );
}

export default Spinner;
