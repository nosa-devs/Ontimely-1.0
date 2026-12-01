function WelcomeScreen({ onGetStarted, onSignIn, onContinueOffline }) {
  return (
    <div className="app welcome-app">
      <div className="welcome-body">
        <span className="welcome-badge">Ontimely</span>
        <h1>Stay ahead of every deadline.</h1>
        <p>
          Track upcoming coursework, weigh assignments by grade impact, and
          keep your schedule clear without the clutter.
        </p>
      </div>

      <div className="welcome-actions">
        <button
          type="button"
          className="btn btn-primary btn-md"
          onClick={onGetStarted}
        >
          Get started
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-md"
          onClick={onSignIn}
        >
          I already have an account
        </button>

        {onContinueOffline && (
          <button
            type="button"
            className="btn btn-ghost btn-md"
            onClick={onContinueOffline}
          >
            Continue offline
          </button>
        )}
      </div>
    </div>
  );
}

export default WelcomeScreen;
