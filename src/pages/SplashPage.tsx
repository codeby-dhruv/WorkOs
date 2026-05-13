export default function SplashPage() {
  return (
    <div style={{
      width: '100%',
      height: '100vh',
      backgroundColor: '#47a33c',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      margin: 0,
      padding: 0,
    }}>
      <img 
        src="/splace.png" 
        alt="Splash"
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
        }}
      />
    </div>
  );
}
