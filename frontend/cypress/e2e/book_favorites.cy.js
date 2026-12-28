describe('Book Favorites App', () => {
  // generate a random username and password for the e2e tests
  const username = `e2euser${Math.floor(Math.random() * 1000)}`;
  const password = `e2epass${Math.floor(Math.random() * 1000)}`;
  const user = { username, password };

  beforeEach(() => {
    cy.visit('http://localhost:5173');
  });

  it('should allow a new user to register and login', () => {
    cy.contains('Create Account').click();
    cy.get('input[name="username"]').type(user.username);
    cy.get('input[name="password"]').type(user.password);
    cy.get('button#register').click();
    cy.contains('Registration successful! You can now log in.').should('exist');
    // wait for a bit to ensure the success message is visible
    cy.wait(2000);
    cy.get('input[name="username"]').type(user.username);
    cy.get('input[name="password"]').type(user.password);
    cy.get('button#login').click();
    cy.contains(`Hi, ${user.username}`).should('exist');
    cy.get('header').should('contain', `Hi, ${user.username} (Member)`);
    cy.reload();
    cy.get('header').should('contain', `Hi, ${user.username} (Member)`);
    cy.contains('Favorites').should('exist');
  });

  it('displays and restores the administrator type for an existing session', () => {
    cy.contains('Login').click();
    cy.get('input[name="username"]').type('sandra');
    cy.get('input[name="password"]').type('sandra');
    cy.get('button#login').click();
    cy.get('header').should('contain', 'Hi, sandra (Administrator)');
    cy.window().then(win => win.localStorage.removeItem('userType'));
    cy.reload();
    cy.get('header').should('contain', 'Hi, sandra (Administrator)');
    cy.get('button#logout').click();
    cy.window().its('localStorage.userType').should('be.undefined');
  });

  it('should show books and allow adding to favorites', () => {
    // Login first
    cy.contains('Login').click();
    cy.get('input[name="username"]').type(user.username);
    cy.get('input[name="password"]').type(user.password);
    cy.get('button#login').click();
    cy.contains('Books').click();
    cy.contains('h2', 'Books').should('exist');
    cy.get('button').contains('Add to Favorites').first().click();
    cy.get('a#favorites-link').click();
    cy.get('h2').contains('My Favorite Books').should('exist');
  });

  it('should report removal failures and remove favorites without deleting books', () => {
    cy.contains('Login').click();
    cy.get('input[name="username"]').type(user.username);
    cy.get('input[name="password"]').type(user.password);
    cy.get('button#login').click();
    cy.get('h2').contains('My Favorite Books').should('exist');
    cy.get('li').first().find('strong').invoke('text').then(title => {
      cy.intercept({ method: 'DELETE', url: '**/api/favorites/*', times: 1 }, { statusCode: 500 }).as('failedRemoval');
      cy.get('li').contains(title).parent().contains('Remove from Favorites').click();
      cy.wait('@failedRemoval');
      cy.get('[role="alert"]').should('contain', 'Failed to remove');
      cy.get('li').should('contain', title);

      cy.intercept('DELETE', '**/api/favorites/*').as('removeFavorite');
      cy.get('li').contains(title).parent().contains('Remove from Favorites').click();
      cy.wait('@removeFavorite').its('response.statusCode').should('eq', 200);
      cy.get('[role="status"]').should('contain', `${title} was removed`);
      cy.contains('li', title).should('not.exist');
      cy.reload();
      cy.get('h2').contains('My Favorite Books').should('exist');
      cy.contains('No favorite books yet.').should('exist');
      cy.get('a#books-link').click();
      cy.contains(title).should('exist');
    });
  });

  it('should logout and protect routes', () => {
    // Login first
    cy.contains('Login').click();
    cy.get('input[name="username"]').type(user.username);
    cy.get('input[name="password"]').type(user.password);
    cy.get('button#login').click();
    cy.get('button#logout').click();
    cy.contains('Login').should('exist');
    cy.visit('http://localhost:5173/books');
    cy.url().should('eq', 'http://localhost:5173/');
  });
});
