
const MyButton = ({ children,icon, className, onClick = () => {}, disabled=false, ...rest }) => {
  return (
    <button 
        {...rest}
        disabled={disabled}
        onClick={onClick}
        className={`
            flex justify-center items-center gap-3 w-fit px-6 py-2
            text-textPrimary drop-shadow-md rounded-md 
            bg-primary hover:bg-tertiary cursor-pointer disabled:cursor-not-allowed
            transition-all duration-300 ease-in-out
            ${className}
        `}
    >
      {icon && <span>
        {icon}
      </span>}
      <span>
        {children}
      </span>
    </button>
  );
};

export default MyButton;