import { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Get language from localStorage or default to Georgian
    return localStorage.getItem('language') || 'ka';
  });

  useEffect(() => {
    // Save language preference to localStorage
    localStorage.setItem('language', language);
    console.log('✅ Language changed to:', language);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prevLang => prevLang === 'ka' ? 'en' : 'ka');
  };

  const t = (key) => {
    const translation = translations[language]?.[key] || key;
    return translation;
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

const translations = {
  ka: {
    // Common
    'loading': 'იტვირთება...',
    'save': 'შენახვა',
    'saving': 'შენახვა...',
    'cancel': 'გაუქმება',
    'delete': 'წაშლა',
    'edit': 'რედაქტირება',
    'search': 'ძიება',
    'filter': 'ფილტრი',
    'actions': 'მოქმედებები',
    'close': 'დახურვა',
    'submit': 'გაგზავნა',
    'back': 'უკან',
    'next': 'შემდეგი',
    'previous': 'წინა',
    'yes': 'კი',
    'no': 'არა',
    'confirm': 'დადასტურება',
    
    // Navigation
    'nav.dashboard': 'მთავარი',
    'nav.news': 'სიახლეები',
    'nav.chat': 'ჩატი',
    'nav.folder': 'დოკუმენტები',
    'nav.settings': 'პარამეტრები',
    'nav.polls': 'გამოკითხვები',
    'nav.activityLog': 'აქტივობის ისტორია',
    'nav.registerUser': 'მომხმარებლის რეგისტრაცია',
    
    // Header
    'header.notifications': 'შეტყობინებები',
    'header.profile': 'პროფილი',
    'header.logout': 'გასვლა',
    
    // Auth
    'auth.login': 'შესვლა',
    'auth.systemLogin': 'სისტემაში შესვლა',
    'auth.platformTitle': 'ICP საკომუნიკაციო პლატფორმა',
    'auth.email': 'ელ. ფოსტა',
    'auth.username': 'მომხმარებლის სახელი / ელ. ფოსტა',
    'auth.usernamePlaceholder': 'შეიყვანეთ მომხმარებლის სახელი',
    'auth.password': 'პაროლი',
    'auth.passwordPlaceholder': 'შეიყვანეთ პაროლი',
    'auth.forgotPassword': 'დაგავიწყდა პაროლი?',
    'auth.rememberMe': 'დამახსოვრება',
    'auth.loggingIn': 'შესვლა...',
    'auth.loginButton': 'შესვლა',
    'auth.welcomeBack': 'კეთილი იყოს თქვენი დაბრუნება!',
    'auth.enterCredentials': 'გთხოვთ შეიყვანოთ თქვენი მონაცემები',
    'auth.tooManyAttempts': 'ძალიან ბევრი წარუმატებელი მცდელობა. გთხოვთ დაელოდოთ {time} წუთს.',
    'auth.failedAttempt': 'წარუმატებელი მცდელობა {current}/5. დარჩენილი: {remaining}',
    'auth.companyFooter': '©ICP  კომპანიის თანამშრომლებისთვის',
    
    // Password Reset
    'passwordReset.title': 'პაროლის აღდგენა',
    'passwordReset.description': 'შეიყვანეთ თქვენი ელ. ფოსტა პაროლის აღსადგენად',
    'passwordReset.emailSent': 'ინსტრუქციები გამოგზავნილია თქვენს ელ. ფოსტაზე',
    'passwordReset.sendInstructions': 'ინსტრუქციების გაგზავნა',
    'passwordReset.backToLogin': 'დაბრუნება შესვლის გვერდზე',
    'passwordReset.newPassword': 'ახალი პაროლი',
    'passwordReset.confirmPassword': 'პაროლის დადასტურება',
    'passwordReset.resetPassword': 'პაროლის აღდგენა',
    'passwordReset.passwordChanged': 'პაროლი წარმატებით შეიცვალა!',
    
    // Register
    'register.title': 'ახალი თანამშრომლის რეგისტრაცია',
    'register.subtitle': 'კომპანიის თანამშრომლის დამატება სისტემაში',
    'register.name': 'სახელი',
    'register.namePlaceholder': 'შეიყვანეთ სრული სახელი',
    'register.email': 'ელ. ფოსტა',
    'register.emailPlaceholder': 'email@company.com',
    'register.password': 'პაროლი',
    'register.passwordPlaceholder': 'მინიმუმ 8 სიმბოლო',
    'register.confirmPassword': 'პაროლის დადასტურება',
    'register.confirmPasswordPlaceholder': 'გაიმეორეთ პაროლი',
    'register.addEmployee': 'თანამშრომლის დამატება',
    'register.registering': 'რეგისტრაცია...',
    'register.success': 'მომხმარებელი "{name}" წარმატებით დარეგისტრირდა!',
    'register.footer': '©ICP კომპანიის თანამშრომლებისთვის',
    'register.required': '*',
    
    // Validation
    'validation.nameMin': 'სახელი უნდა იყოს მინიმუმ 3 სიმბოლო',
    'validation.emailInvalid': 'გთხოვთ შეიყვანოთ სწორი ელ. ფოსტა',
    'validation.passwordMin': 'პაროლი უნდა იყოს მინიმუმ 8 სიმბოლო',
    'validation.passwordMismatch': 'პაროლები არ ემთხვევა',
    
    // Errors
    'error.registrationFailed': 'რეგისტრაცია ვერ მოხერხდა. გთხოვთ სცადოთ თავიდან.',
    'error.loginFailed': 'შესვლა ვერ მოხერხდა. გთხოვთ შეამოწმოთ თქვენი მონაცემები.',
    'error.sendMessageFailed': 'შეტყობინების გაგზავნა ვერ მოხერხდა',
    'error.deleteMessageFailed': 'შეტყობინების წაშლა ვერ მოხერხდა',
    
    // Confirmations
    'confirm.deleteMessage': 'ნამდვილად გსურთ შეტყობინების წაშლა?',
    
    // Dashboard
    'dashboard.greeting.morning': 'დილა მშვიდობისა',
    'dashboard.greeting.afternoon': 'დღე მშვიდობისა',
    'dashboard.greeting.evening': 'საღამო მშვიდობისა',
    'dashboard.welcome': 'კეთილი იყოს შენი დაბრუნება ICP პლატფორმაზე',
    'dashboard.newPosts': 'ახალი პოსტი',
    'dashboard.documents': 'დოკუმენტი',
    'dashboard.polls': 'კენჭისყრა',
    'dashboard.newsAndPosts': 'სიახლეები და პოსტები',
    'dashboard.viewAll': 'ყველას ნახვა',
    'dashboard.quickActions': 'სწრაფი მოქმედებები',
    'dashboard.createPost': 'პოსტის შექმნა',
    'dashboard.uploadDocument': 'დოკუმენტის ატვირთვა',
    'dashboard.createPoll': 'გამოკითხვის შექმნა',
    'dashboard.openChat': 'ჩატის გახსნა',
    'dashboard.hoursAgo': '{hours} საათის წინ',
    'dashboard.daysAgo': '{days} დღის წინ',
    'dashboard.recentDocuments': 'ბოლო დოკუმენტები',
    'dashboard.recentActivity': 'ბოლო აქტივობა',
    'dashboard.activePolls': 'აქტიური კენჭისყრები',
    
    // Dashboard Demo Content
    'dashboard.post1.title': 'კომპანიის ახალი განახლება',
    'dashboard.post1.desc': 'გაეცანით ჩვენი კომპანიის უახლეს სიახლეებს და განახლებებს...',
    'dashboard.post2.title': 'მნიშვნელოვანი შეტყობინება',
    'dashboard.post2.desc': 'გთხოვთ გაეცნოთ ახალ პოლიტიკას და პროცედურებს...',
    'dashboard.post3.title': 'წარმატებული პროექტი',
    'dashboard.post3.desc': 'ჩვენმა გუნდმა წარმატებით დაასრულა ახალი პროექტი...',
    'dashboard.author.admin': 'ადმინისტრატორი',
    'dashboard.author.hr': 'HR განყოფილება',
    'dashboard.author.pm': 'პროექტების მენეჯერი',
    'dashboard.time.hoursAgo': '{hours} საათის წინ',
    'dashboard.time.daysAgo': '{days} დღის წინ',
    
    // Dashboard Polls
    'dashboard.pollsTitle': 'კენჭისყრები',
    'dashboard.poll1.title': 'საუკეთესო თანამშრომელი თვის',
    'dashboard.poll1.desc': 'მიეცით ხმა თქვენს საყვარელ კანდიდატს',
    'dashboard.pollStatus.active': 'აქტიური',
    'dashboard.pollVotes': 'ხმების რაოდენობა:',
    'dashboard.pollVotesCount': '{count} ხმა',
    'dashboard.pollVote': 'ხმის მიცემა',
    
    // Dashboard Quick Actions
    'dashboard.quickActionsDesc': 'სწრაფად შეასრულეთ ყველაზე ხშირად გამოყენებული მოქმედებები',
    
    // Dashboard Polls 2
    'dashboard.poll2.title': 'ოფისის ახალი დიზაინი',
    'dashboard.poll2.desc': 'აირჩიეთ სასურველი ვარიანტი',
    
    // Dashboard Documents
    'dashboard.docsRepository': 'დოკუმენტების რეპოზიტორი',
    
    // Posts/News
    'posts.title': 'სიახლეები',
    'posts.newsAndPosts': 'სიახლეები და პოსტები',
    'posts.companyNews': 'კომპანიის უახლესი სიახლეები და განცხადებები',
    'posts.createNew': 'ახალი პოსტის შექმნა',
    'posts.search': 'სიახლეების ძიება...',
    'posts.searchByTitle': 'ძიება სათაურით...',
    'posts.filter': 'ფილტრი',
    'posts.category': 'კატეგორია',
    'posts.allCategories': 'ყველა',
    'posts.sort': 'დალაგება',
    'posts.newestFirst': 'უახლესი პირველი',
    'posts.oldestFirst': 'უძველესი პირველი',
    'posts.readMore': 'ვრცლად',
    'posts.author': 'ავტორი',
    'posts.publishedOn': 'გამოქვეყნდა',
    'posts.noResults': 'პოსტები არ მოიძებნა',
    
    // Polls
    'polls.title': 'გამოკითხვები',
    'polls.participate': 'მონაწილეობის მიღება კომპანიის კენჭისყრებში',
    'polls.createNew': 'ახალი გამოკითხვის შექმნა',
    'polls.active': 'აქტიური',
    'polls.activePolls': 'აქტიური კენჭისყრები',
    'polls.completedPolls': 'დასრულებული კენჭისყრები',
    'polls.noActivePolls': 'აქტიური კენჭისყრები არ არის',
    'polls.closed': 'დახურული',
    'polls.vote': 'ხმის მიცემა',
    'polls.votes': 'ხმა',
    'polls.results': 'შედეგები',
    'polls.endDate': 'დასრულების თარიღი',
    
    // Documents
    'docs.title': 'დოკუმენტები',
    'docs.repository': 'დოკუმენტების რეპოზიტორი',
    'docs.management': 'კომპანიის დოკუმენტების მართვა',
    'docs.upload': 'დოკუმენტის ატვირთვა',
    'docs.search': 'დოკუმენტების ძიება...',
    'docs.searchByName': 'ძიება დოკუმენტის სახელით...',
    'docs.show': 'ჩვენება',
    'docs.noResults': 'დოკუმენტები არ მოიძებნა',
    'docs.download': 'ჩამოტვირთვა',
    'docs.delete': 'წაშლა',
    'docs.uploadedBy': 'ატვირთა',
    'docs.uploadDate': 'ატვირთვის თარიღი',
    
    // Chat
    'chat.title': 'ჩატი',
    'chat.generalChat': 'ზოგადი ჩათი',
    'chat.search': 'მომხმარებლების ძიება...',
    'chat.online': 'ონლაინ',
    'chat.offline': 'ოფლაინ',
    'chat.onlineUsers': 'ონლაინ მომხმარებლები',
    'chat.usersOnline': '{count} მომხმარებელი ონლაინ',
    'chat.typeMessage': 'შეიყვანეთ შეტყობინება...',
    'chat.writeMessage': 'დაწერეთ შეტყობინება...',
    'chat.send': 'გაგზავნა',
    'chat.noMessages': 'შეტყობინებები ჯერ არ არის',
    'chat.noMessagesYet': 'შეტყობინებები არ არის',
    'chat.beFirst': 'გახდი პირველი ვინც დაწერს შეტყობინებას!',
    
    // Users
    'users.title': 'მომხმარებლები',
    'users.search': 'მომხმარებლის ძიება...',
    'users.role': 'როლი',
    'users.email': 'ელ. ფოსტა',
    'users.status': 'სტატუსი',
    'users.actions': 'მოქმედებები',
    'users.admin': 'ადმინისტრატორი',
    'users.user': 'მომხმარებელი',
    
    // Profile
    'profile.title': 'პროფილი',
    'profile.settings': 'პროფილის პარამეტრები',
    'profile.manageProfile': 'მართეთ თქვენი პროფილის ინფორმაცია და პარამეტრები',
    'profile.personalInfo': 'პირადი ინფორმაცია',
    'profile.profileInfo': 'პროფილის ინფორმაცია',
    'profile.accountInfo': 'ანგარიშის ინფორმაცია',
    'profile.profilePicture': 'პროფილის სურათი',
    'profile.changePicture': 'სურათის შეცვლა',
    'profile.imageFormat': 'JPG, GIF or PNG. მაქსიმუმ 2MB',
    'profile.firstName': 'სახელი',
    'profile.lastName': 'გვარი',
    'profile.name': 'სახელი',
    'profile.email': 'ელ. ფოსტა',
    'profile.phone': 'ტელეფონი',
    'profile.phoneNumber': 'ტელეფონის ნომერი',
    'profile.username': 'მომხმარებლის სახელი',
    'profile.role': 'როლი',
    'profile.employee': 'თანამშრომელი',
    'profile.registrationDate': 'რეგისტრაციის თარიღი',
    'profile.lastLogin': 'ბოლო შესვლა',
    'profile.changePassword': 'პაროლის შეცვლა',
    'profile.currentPassword': 'მიმდინარე პაროლი',
    'profile.newPassword': 'ახალი პაროლი',
    'profile.passwordRequirements': 'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს, 1 დიდ ასოს და 1 ციფრს',
    'profile.confirmNewPassword': 'ახალი პაროლის დადასტურება',
    'profile.confirmPassword': 'პაროლის დადასტურება',
    'profile.saveChanges': 'ცვლილებების შენახვა',
    'profile.notifications': 'შეტყობინებები',
    
    // Audit Log
    'audit.title': 'აქტივობის ლოგი',
    'audit.subtitle': 'სისტემის ყველა მოქმედების ისტორია',
    'audit.export': 'CSV ექსპორტი',
    'audit.exportFailed': 'ექსპორტი ვერ მოხერხდა',
    'audit.actionType': 'მოქმედების ტიპი',
    'audit.allActions': 'ყველა',
    'audit.search': 'ძიება',
    'audit.searchDescription': 'ძიება აღწერაში...',
    'audit.user': 'მომხმარებელი',
    'audit.username': 'მომხმარებლის სახელი',
    'audit.dateFrom': 'თარიღიდან',
    'audit.dateTo': 'თარიღამდე',
    'audit.time': 'დრო',
    'audit.action': 'მოქმედება',
    'audit.description': 'აღწერა',
    'audit.ipAddress': 'IP მისამართი',
    'audit.system': 'სისტემა',
    'audit.noResults': 'აქტივობები არ მოიძებნა',
    'audit.changeFilters': 'შეცვალე ფილტრები და სცადე ხელახლა',
    'audit.pagination': 'გვერდი {current} / {total} • სულ {count} ჩანაწერი',
    'audit.previous': 'წინა',
    'audit.next': 'შემდეგი',
    'audit.date': 'თარიღი',
    'audit.details': 'დეტალები',
    
    // Audit Actions
    'audit.action.login': 'შესვლა',
    'audit.action.logout': 'გასვლა',
    'audit.action.user_created': 'მომხმარებლის შექმნა',
    'audit.action.user_deleted': 'მომხმარებლის წაშლა',
    'audit.action.document_uploaded': 'დოკუმენტის ატვირთვა',
    'audit.action.document_downloaded': 'დოკუმენტის ჩამოტვირთვა',
    'audit.action.document_deleted': 'დოკუმენტის წაშლა',
    'audit.action.post_created': 'პოსტის შექმნა',
    'audit.action.post_deleted': 'პოსტის წაშლა',
    'audit.action.poll_created': 'კენჭისყრის შექმნა',
    'audit.action.poll_ended': 'კენჭისყრის დასრულება',
    'audit.action.vote_cast': 'ხმის მიცემა',
  },
  en: {
    // Common
    'loading': 'Loading...',
    'save': 'Save',
    'saving': 'Saving...',
    'cancel': 'Cancel',
    'delete': 'Delete',
    'edit': 'Edit',
    'search': 'Search',
    'filter': 'Filter',
    'actions': 'Actions',
    'close': 'Close',
    'submit': 'Submit',
    'back': 'Back',
    'next': 'Next',
    'previous': 'Previous',
    'yes': 'Yes',
    'no': 'No',
    'confirm': 'Confirm',
    
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.news': 'News',
    'nav.chat': 'Chat',
    'nav.folder': 'Folder',
    'nav.settings': 'Settings',
    'nav.polls': 'Polls',
    'nav.activityLog': 'Activity Log',
    'nav.registerUser': 'Register User',
    
    // Header
    'header.notifications': 'Notifications',
    'header.profile': 'Profile',
    'header.logout': 'Logout',
    
    // Auth
    'auth.login': 'Login',
    'auth.systemLogin': 'System Login',
    'auth.platformTitle': 'ICP Communication Platform',
    'auth.email': 'Email',
    'auth.username': 'Username / Email',
    'auth.usernamePlaceholder': 'Enter username',
    'auth.password': 'Password',
    'auth.passwordPlaceholder': 'Enter password',
    'auth.forgotPassword': 'Forgot Password?',
    'auth.rememberMe': 'Remember Me',
    'auth.loggingIn': 'Logging in...',
    'auth.loginButton': 'Sign In',
    'auth.welcomeBack': 'Welcome Back!',
    'auth.enterCredentials': 'Please enter your credentials',
    'auth.tooManyAttempts': 'Too many failed attempts. Please wait {time} minutes.',
    'auth.failedAttempt': 'Failed attempt {current}/5. Remaining: {remaining}',
    'auth.companyFooter': '©ICP For Company Employees',
    
    // Password Reset
    'passwordReset.title': 'Password Reset',
    'passwordReset.description': 'Enter your email to reset your password',
    'passwordReset.emailSent': 'Instructions have been sent to your email',
    'passwordReset.sendInstructions': 'Send Instructions',
    'passwordReset.backToLogin': 'Back to Login',
    'passwordReset.newPassword': 'New Password',
    'passwordReset.confirmPassword': 'Confirm Password',
    'passwordReset.resetPassword': 'Reset Password',
    'passwordReset.passwordChanged': 'Password successfully changed!',
    
    // Register
    'register.title': 'New Employee Registration',
    'register.subtitle': 'Add a company employee to the system',
    'register.name': 'Name',
    'register.namePlaceholder': 'Enter full name',
    'register.email': 'Email',
    'register.emailPlaceholder': 'email@company.com',
    'register.password': 'Password',
    'register.passwordPlaceholder': 'Minimum 8 characters',
    'register.confirmPassword': 'Confirm Password',
    'register.confirmPasswordPlaceholder': 'Repeat password',
    'register.addEmployee': 'Add Employee',
    'register.registering': 'Registering...',
    'register.success': 'User "{name}" successfully registered!',
    'register.footer': '©ICP For Company Employees',
    'register.required': '*',
    
    // Validation
    'validation.nameMin': 'Name must be at least 3 characters',
    'validation.emailInvalid': 'Please enter a valid email',
    'validation.passwordMin': 'Password must be at least 8 characters',
    'validation.passwordMismatch': 'Passwords do not match',
    
    // Errors
    'error.registrationFailed': 'Registration failed. Please try again.',
    'error.loginFailed': 'Login failed. Please check your credentials.',
    'error.sendMessageFailed': 'Failed to send message',
    'error.deleteMessageFailed': 'Failed to delete message',
    
    // Confirmations
    'confirm.deleteMessage': 'Are you sure you want to delete this message?',
    
    // Dashboard
    'dashboard.greeting.morning': 'Good morning',
    'dashboard.greeting.afternoon': 'Good afternoon',
    'dashboard.greeting.evening': 'Good evening',
    'dashboard.welcome': 'Welcome back to ICP Platform',
    'dashboard.newPosts': 'New Posts',
    'dashboard.documents': 'Documents',
    'dashboard.polls': 'Polls',
    'dashboard.newsAndPosts': 'News and Posts',
    'dashboard.viewAll': 'View All',
    'dashboard.quickActions': 'Quick Actions',
    'dashboard.createPost': 'Create Post',
    'dashboard.uploadDocument': 'Upload Document',
    'dashboard.createPoll': 'Create Poll',
    'dashboard.openChat': 'Open Chat',
    'dashboard.hoursAgo': '{hours} hours ago',
    'dashboard.daysAgo': '{days} days ago',
    'dashboard.recentDocuments': 'Recent Documents',
    'dashboard.recentActivity': 'Recent Activity',
    'dashboard.activePolls': 'Active Polls',
    
    // Dashboard Demo Content
    'dashboard.post1.title': 'Company New Update',
    'dashboard.post1.desc': 'Check out the latest news and updates from our company...',
    'dashboard.post2.title': 'Important Announcement',
    'dashboard.post2.desc': 'Please review the new policies and procedures...',
    'dashboard.post3.title': 'Successful Project',
    'dashboard.post3.desc': 'Our team has successfully completed the new project...',
    'dashboard.author.admin': 'Administrator',
    'dashboard.author.hr': 'HR Department',
    'dashboard.author.pm': 'Project Manager',
    'dashboard.time.hoursAgo': '{hours} hours ago',
    'dashboard.time.daysAgo': '{days} days ago',
    
    // Dashboard Polls
    'dashboard.pollsTitle': 'Polls',
    'dashboard.poll1.title': 'Employee of the Month',
    'dashboard.poll1.desc': 'Vote for your favorite candidate',
    'dashboard.pollStatus.active': 'Active',
    'dashboard.pollVotes': 'Vote Count:',
    'dashboard.pollVotesCount': '{count} votes',
    'dashboard.pollVote': 'Vote',
    
    // Dashboard Quick Actions
    'dashboard.quickActionsDesc': 'Quickly perform your most frequently used actions',
    
    // Dashboard Polls 2
    'dashboard.poll2.title': 'New Office Design',
    'dashboard.poll2.desc': 'Choose your preferred option',
    
    // Dashboard Documents
    'dashboard.docsRepository': 'Documents Repository',
    
    // Posts/News
    'posts.title': 'News',
    'posts.newsAndPosts': 'News and Posts',
    'posts.companyNews': 'Company\'s latest news and announcements',
    'posts.createNew': 'Create New Post',
    'posts.search': 'Search news...',
    'posts.searchByTitle': 'Search by title...',
    'posts.filter': 'Filter',
    'posts.category': 'Category',
    'posts.allCategories': 'All',
    'posts.sort': 'Sort',
    'posts.newestFirst': 'Newest First',
    'posts.oldestFirst': 'Oldest First',
    'posts.readMore': 'Read More',
    'posts.author': 'Author',
    'posts.publishedOn': 'Published on',
    'posts.noResults': 'No posts found',
    
    // Polls
    'polls.title': 'Polls',
    'polls.participate': 'Participate in company polls',
    'polls.createNew': 'Create New Poll',
    'polls.active': 'Active',
    'polls.activePolls': 'Active Polls',
    'polls.completedPolls': 'Completed Polls',
    'polls.noActivePolls': 'No active polls',
    'polls.closed': 'Closed',
    'polls.vote': 'Vote',
    'polls.votes': 'votes',
    'polls.results': 'Results',
    'polls.endDate': 'End Date',
    
    // Documents
    'docs.title': 'Documents',
    'docs.repository': 'Documents Repository',
    'docs.management': 'Company documents management',
    'docs.upload': 'Upload Document',
    'docs.search': 'Search documents...',
    'docs.searchByName': 'Search by document name...',
    'docs.show': 'Show',
    'docs.noResults': 'No documents found',
    'docs.download': 'Download',
    'docs.delete': 'Delete',
    'docs.uploadedBy': 'Uploaded by',
    'docs.uploadDate': 'Upload Date',
    
    // Chat
    'chat.title': 'Chat',
    'chat.generalChat': 'General Chat',
    'chat.search': 'Search users...',
    'chat.online': 'Online',
    'chat.offline': 'Offline',
    'chat.onlineUsers': 'Online Users',
    'chat.usersOnline': '{count} users online',
    'chat.typeMessage': 'Type a message...',
    'chat.writeMessage': 'Write a message...',
    'chat.send': 'Send',
    'chat.noMessages': 'No messages yet',
    'chat.noMessagesYet': 'No messages',
    'chat.beFirst': 'Be the first to write a message!',
    
    // Users
    'users.title': 'Users',
    'users.search': 'Search user...',
    'users.role': 'Role',
    'users.email': 'Email',
    'users.status': 'Status',
    'users.actions': 'Actions',
    'users.admin': 'Administrator',
    'users.user': 'User',
    
    // Profile
    'profile.title': 'Profile',
    'profile.settings': 'Profile Settings',
    'profile.manageProfile': 'Manage your profile information and settings',
    'profile.personalInfo': 'Personal Information',
    'profile.profileInfo': 'Profile Information',
    'profile.accountInfo': 'Account Information',
    'profile.profilePicture': 'Profile Picture',
    'profile.changePicture': 'Change Picture',
    'profile.imageFormat': 'JPG, GIF or PNG. Max 2MB',
    'profile.firstName': 'First Name',
    'profile.lastName': 'Last Name',
    'profile.name': 'Name',
    'profile.email': 'Email',
    'profile.phone': 'Phone',
    'profile.phoneNumber': 'Phone Number',
    'profile.username': 'Username',
    'profile.role': 'Role',
    'profile.employee': 'Employee',
    'profile.registrationDate': 'Registration Date',
    'profile.lastLogin': 'Last Login',
    'profile.changePassword': 'Change Password',
    'profile.currentPassword': 'Current Password',
    'profile.newPassword': 'New Password',
    'profile.passwordRequirements': 'Password must contain at least 8 characters, 1 uppercase letter and 1 number',
    'profile.confirmNewPassword': 'Confirm New Password',
    'profile.confirmPassword': 'Confirm Password',
    'profile.saveChanges': 'Save Changes',
    'profile.notifications': 'Notifications',
    
    // Audit Log
    'audit.title': 'Activity Log',
    'audit.subtitle': 'History of all system activities',
    'audit.export': 'CSV Export',
    'audit.exportFailed': 'Export failed',
    'audit.actionType': 'Action Type',
    'audit.allActions': 'All',
    'audit.search': 'Search',
    'audit.searchDescription': 'Search in description...',
    'audit.user': 'User',
    'audit.username': 'Username',
    'audit.dateFrom': 'Date From',
    'audit.dateTo': 'Date To',
    'audit.time': 'Time',
    'audit.action': 'Action',
    'audit.description': 'Description',
    'audit.ipAddress': 'IP Address',
    'audit.system': 'System',
    'audit.noResults': 'No activities found',
    'audit.changeFilters': 'Change filters and try again',
    'audit.pagination': 'Page {current} / {total} • Total {count} records',
    'audit.previous': 'Previous',
    'audit.next': 'Next',
    'audit.date': 'Date',
    'audit.details': 'Details',
    
    // Audit Actions
    'audit.action.login': 'Login',
    'audit.action.logout': 'Logout',
    'audit.action.user_created': 'User Created',
    'audit.action.user_deleted': 'User Deleted',
    'audit.action.document_uploaded': 'Document Uploaded',
    'audit.action.document_downloaded': 'Document Downloaded',
    'audit.action.document_deleted': 'Document Deleted',
    'audit.action.post_created': 'Post Created',
    'audit.action.post_deleted': 'Post Deleted',
    'audit.action.poll_created': 'Poll Created',
    'audit.action.poll_ended': 'Poll Ended',
    'audit.action.vote_cast': 'Vote Cast',
  },
};

export default LanguageContext;

