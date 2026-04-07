import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useAuctions } from './hooks/useAuctions';
import Header from './components/Header';
import HomeView from './components/HomeView';
import CreateLotView from './components/CreateLotView';
import AuthModal from './components/modals/AuthModal';
import CardModal from './components/modals/CardModal';
import DeleteConfirmModal from './components/modals/DeleteConfirmModal';
import DeleteReasonModal from './components/modals/DeleteReasonModal';
import EditLotModal from './components/modals/EditLotModal';
import AuthRequiredModal from './components/modals/AuthRequiredModal';
import PendingLotModal from './components/modals/PendingLotModal';
import FutureLotModal from './components/modals/FutureLotModal';
import UserProfileView from './components/UserProfileView';
import './App.css';

function AppContent() {
  const { currentUser, isAdmin } = useAuth();
  const {
    auctions,
    pendingAuctions,
    notifications,
    addPendingAuction,
    cancelPendingAuctionByUser,
    resolveCancelledPendingAuction,
    approveAuction,
    rejectAuction,
    deleteAuction,
    updateAuction,
    updateAuctionPrice,
    addNotification,
    markAllNotificationsAsRead,
    getUserNotifications,
    getUnreadCount,
    getActiveAuctions,
    getFutureAuctions
  } = useAuctions();

  const [view, setView] = useState('home');
  const [selectedAuction, setSelectedAuction] = useState(null);
  const [modalState, setModalState] = useState({
    login: false,
    register: false,
    card: false,
    deleteConfirm: false,
    deleteReason: false,
    edit: false,
    authRequired: false,
    pending: false,
    futureLot: false
  });
  const [pendingDelete, setPendingDelete] = useState({
    id: null,
    isRejection: false,
    authorLogin: null,
    auctionTitle: null
  });

  const activeAuctions = getActiveAuctions(isAdmin);
  const futureAuctions = getFutureAuctions();

  const openModal = (modalName, mode = null, auctionId = null) => {
    if (auctionId) {
      let auction = auctions.find(a => a.id === auctionId);
      if (!auction) {
        auction = pendingAuctions.find(a => a.id === auctionId);
      }
      setSelectedAuction(auction);
    }

    setModalState(prev => ({ ...prev, [modalName]: true }));
  };

  const closeModal = (modalName) => {
    setModalState(prev => ({ ...prev, [modalName]: false }));
    setSelectedAuction(null);
  };

  const handleCreateLot = (lotData) => {
    if (!currentUser || isAdmin) return;

    const pendingAuction = {
      title: lotData.title,
      description: lotData.description,
      startPrice: lotData.startPrice,
      imageUrl: lotData.imageUrl,
      createdBy: currentUser.login
    };

    addPendingAuction(pendingAuction);

    addNotification(currentUser.login, "pending_approval", {
      auctionTitle: lotData.title,
      message: `Ваш лот "${lotData.title}" отправлен на модерацию`
    });

    alert("Лот отправлен на модерацию. Вы получите уведомление после решения администратора.");
    setView('home');
  };

  const handleApproveAuction = (updatedAuction, category, publishAt) => {
    const success = approveAuction(updatedAuction, category, publishAt);
    if (success) {
      alert("Лот одобрен и запланирован к публикации!");
      closeModal('pending');
    } else {
      alert("Невозможно опубликовать: пользователь отменил заявку.");
      closeModal('pending');
    }
  };

  const handleRejectAuction = (auctionId) => {
    const auction = pendingAuctions.find(a => a.id === auctionId);
    if (auction) {
      setPendingDelete({
        id: auctionId,
        isRejection: true,
        authorLogin: auction.createdBy,
        auctionTitle: auction.title
      });
      closeModal('pending');
      openModal('deleteReason');
    }
  };

  const handleDeleteWithReason = (reason) => {
    const cleanedReason = reason.trim();
    if (!pendingDelete.id) {
      alert("Не удалось удалить лот: не найден идентификатор.");
      return;
    }

    let success = false;
    if (pendingDelete.isRejection) {
      success = rejectAuction(pendingDelete.id, cleanedReason);
    } else {
      success = deleteAuction(pendingDelete.id, cleanedReason);
      if (!success) {
        // Защита от рассинхронизации: если лот оказался в pending, удаляем как заявку.
        success = rejectAuction(pendingDelete.id, cleanedReason);
      }
    }

    if (!success) {
      alert("Не удалось удалить лот. Попробуйте обновить страницу.");
      return;
    }

    setPendingDelete({ id: null, isRejection: false, authorLogin: null, auctionTitle: null });
    closeModal('deleteReason');
  };

  const handleUpdatePrice = (auctionId, newPrice, bidderLogin) => {
    updateAuctionPrice(auctionId, newPrice, bidderLogin);
  };

  const handleLogoutFromProfile = () => {
    setView('home');
  };

  return (
    <div className="app">
      <Header
        view={view}
        setView={setView}
        openModal={openModal}
        notifications={notifications}
        pendingAuctions={pendingAuctions}
        getUserNotifications={getUserNotifications}
        getUnreadCount={getUnreadCount}
        markAllNotificationsAsRead={markAllNotificationsAsRead}
      />

      <main className="main">
        {view === 'home' && (
          <HomeView
            activeAuctions={activeAuctions}
            futureAuctions={futureAuctions}
            openModal={openModal}
            isAdmin={isAdmin}
            currentUser={currentUser}
          />
        )}

        {view === 'create-lot' && (
          <CreateLotView
            onCreateLot={handleCreateLot}
            onCancel={() => setView('home')}
          />
        )}

        {view === 'profile' && (
          <UserProfileView
            currentUser={currentUser}
            auctions={auctions}
            pendingAuctions={pendingAuctions}
            notifications={notifications}
            isAdmin={isAdmin}
            openModal={openModal}
            onCancelPendingLot={cancelPendingAuctionByUser}
            onLogout={handleLogoutFromProfile}
            onBack={() => setView('home')}
          />
        )}
      </main>

      <AuthModal
        isOpen={modalState.login}
        onClose={() => closeModal('login')}
        initialMode="login"
        onSwitchModal={() => openModal('register')}
      />

      <AuthModal
        isOpen={modalState.register}
        onClose={() => closeModal('register')}
        initialMode="register"
        onSwitchModal={() => openModal('login')}
      />

      <CardModal
        isOpen={modalState.card}
        onClose={() => closeModal('card')}
        auction={selectedAuction}
        onUpdatePrice={handleUpdatePrice}
      />

      <DeleteConfirmModal
        isOpen={modalState.deleteConfirm}
        onClose={() => closeModal('deleteConfirm')}
        onConfirm={() => {
          closeModal('deleteConfirm');
          openModal('deleteReason');
        }}
      />

      <DeleteReasonModal
        isOpen={modalState.deleteReason}
        onClose={() => {
          closeModal('deleteReason');
          setPendingDelete({ id: null, isRejection: false, authorLogin: null, auctionTitle: null });
        }}
        onSubmit={handleDeleteWithReason}
      />

      <EditLotModal
        isOpen={modalState.edit}
        onClose={() => closeModal('edit')}
        auction={selectedAuction}
        onSave={updateAuction}
        onDelete={(id) => {
          closeModal('edit');
          setPendingDelete({ id, isRejection: false, authorLogin: null, auctionTitle: null });
          openModal('deleteConfirm');
        }}
      />

      <AuthRequiredModal
        isOpen={modalState.authRequired}
        onClose={() => closeModal('authRequired')}
        openAuthModal={() => {
          closeModal('authRequired');
          openModal('login');
        }}
      />

      <PendingLotModal
        isOpen={modalState.pending}
        onClose={() => closeModal('pending')}
        auction={selectedAuction}
        onApprove={handleApproveAuction}
        onReject={handleRejectAuction}
        onMarkHandled={resolveCancelledPendingAuction}
      />

      <FutureLotModal
        isOpen={modalState.futureLot}
        onClose={() => closeModal('futureLot')}
        auction={selectedAuction}
      />

    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;