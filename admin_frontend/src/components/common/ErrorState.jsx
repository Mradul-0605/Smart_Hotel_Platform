const ErrorState = ({ message, onRetry }) => {
  return (
    <div className="text-center py-12">
      <p className="text-red-500">{message || 'Something went wrong'}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 text-primary font-semibold hover:underline">
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorState;