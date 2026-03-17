import React from 'react';
import AuctionCard from './AuctionCard';

const HomeView = ({ auctions, openModal, isAdmin, currentUser }) => {
  console.log('HomeView auctions:', auctions); // Для отладки
  console.log('HomeView currentUser:', currentUser); // Для отладки

  return (
    <section className="view view-home" id="homeView">
      {auctions.length === 0 ? (
        <p id="noAuctionsMessage" className="no-auctions">Нет активных аукционов</p>
      ) : (
        <div id="auctionsContainer" className="auctions-grid">
          {auctions.map(auction => (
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
    </section>
  );
};

export default HomeView;