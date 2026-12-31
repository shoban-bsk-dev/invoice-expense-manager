const Card = ({ className = '', children, header, footer }) => {
  return (
    <div className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden ${className}`}>
      {header && <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">{header}</div>}
      <div className="px-6 py-4">{children}</div>
      {footer && <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">{footer}</div>}
    </div>
  );
};

export default Card;
