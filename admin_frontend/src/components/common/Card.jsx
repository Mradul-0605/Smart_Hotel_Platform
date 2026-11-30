const Card = ({ children, className = '' }) => {
  return (
    <div className={`bg-white rounded-card shadow-medium p-4 ${className}`}>
      {children}
    </div>
  );
};

export default Card;