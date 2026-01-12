const Contact = () => {
  return (
    <div className="w-full max-w-2xl p-8 space-y-6 bg-gray-800 rounded-lg shadow-md text-center">
      <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
        Contact Us
      </h1>
      <p className="text-lg text-gray-300 leading-relaxed">
        Got a fire question? A business idea? Or just wanna chop it up? Hit us up. Slide into our DMs at:{' '}
        <a href="mailto:yo@bruhlosophy.com" className="text-purple-400 hover:underline">
          yo@bruhlosophy.com
        </a>
      </p>
    </div>
  );
};

export default Contact;
