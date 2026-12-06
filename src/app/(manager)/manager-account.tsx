import AccountScreen from '../../components/AccountScreen';

// Manager's Account tab, at /manager-account. Not /account, because the
// supervisor group already owns that URL - two groups sharing one URL means a
// page reload on web opens whichever group sorts first.
export default AccountScreen;
