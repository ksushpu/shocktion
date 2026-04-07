import React from 'react';
import AuctionCard from './AuctionCard';

const HomeView = ({ activeAuctions, futureAuctions, openModal, isAdmin, currentUser }) => {
  const hasAnyAuctions = activeAuctions.length > 0 || futureAuctions.length > 0;
  const myAuctions = currentUser && !isAdmin
    ? [...activeAuctions, ...futureAuctions].filter((auction) => auction.createdBy === currentUser.login)
    : [];

  return (
    <section className="view view-home" id="homeView">
      {!hasAnyAuctions ? (
        <p id="noAuctionsMessage" className="no-auctions">Нет активных аукционов</p>
      ) : (
        <>
          {currentUser && !isAdmin && (
            <>
              <h2 className="home-section-title">Мои лоты</h2>
              {myAuctions.length === 0 ? (
                <p className="no-auctions">У вас пока нет опубликованных лотов</p>
              ) : (
                <div className="auctions-grid">
                  {myAuctions.map(auction => (
                    <AuctionCard
                      key={`my-${auction.id}`}
                      auction={auction}
                      openModal={openModal}
                      isAdmin={isAdmin}
                      currentUser={currentUser}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          <h2 className="home-section-title">Активные лоты</h2>
          {activeAuctions.length === 0 ? (
            <p className="no-auctions">Сейчас нет активных лотов</p>
          ) : (
            <div id="auctionsContainer" className="auctions-grid">
              {activeAuctions.map(auction => (
                <AuctionCard
                  key={auction.id}
                  auction={auction}
                  openModal={openModal}
                  isAdmin={isAdmin}
                  currentUser={currentUser}
                />
              ))}
            </div>
          )}

          <h2 className="home-section-title">Будущие лоты</h2>
          {futureAuctions.length === 0 ? (
            <p className="no-auctions">Нет запланированных лотов</p>
          ) : (
            <div className="auctions-grid">
              {futureAuctions.map(auction => (
                <AuctionCard
                  key={auction.id}
                  auction={auction}
                  openModal={openModal}
                  isAdmin={isAdmin}
                  currentUser={currentUser}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default HomeView;